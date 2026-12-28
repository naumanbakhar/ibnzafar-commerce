"""Small, dependency-free Ollama client. No API key or remote fallback."""
import ipaddress
import json
import re
import threading
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from django.conf import settings

_INFERENCE_SLOTS = threading.BoundedSemaphore(2)

class LocalAIUnavailable(Exception):
    pass

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def base_url():
    value = settings.OLLAMA_BASE_URL.rstrip('/')
    parsed = urlsplit(value)
    if parsed.scheme != 'http' or parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment:
        raise LocalAIUnavailable('Invalid local Ollama address')
    if parsed.hostname != 'localhost':
        try:
            address = ipaddress.ip_address(parsed.hostname or '')
        except ValueError as exc:
            raise LocalAIUnavailable('Use a loopback or private IP for Ollama') from exc
        if not (address.is_loopback or address.is_private) or address.is_link_local or address.is_unspecified:
            raise LocalAIUnavailable('Ollama must be a trusted local/private address')
    return value

def validate_model(name):
    if not isinstance(name,str) or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9._/-]*(?::[a-zA-Z0-9._-]+)?',name) or 'cloud' in name.lower():
        raise LocalAIUnavailable('A local model tag is required')
    return name

def request_json(path, body=None, timeout=10):
    address = base_url() + path
    req = urllib.request.Request(address, data=json.dumps(body).encode() if body is not None else None,
        headers={'Content-Type':'application/json'}, method='POST' if body is not None else 'GET')
    # Disable system proxies so prompts cannot leave the approved local network.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    try:
        with opener.open(req, timeout=timeout) as response:
            data = json.loads(response.read(2_000_000))
    except (OSError, ValueError, urllib.error.URLError) as exc:
        raise LocalAIUnavailable('Local model unavailable') from exc
    if not isinstance(data,dict) or data.get('error'):
        raise LocalAIUnavailable('Local model returned an error')
    return data

def chat(model, messages, timeout, max_tokens, schema=None):
    payload = {'model':validate_model(model),'messages':messages,'stream':False,'think':False,
        'options':{'temperature':0.2,'num_predict':int(max_tokens),'num_ctx':4096},'keep_alive':'5m'}
    if schema:
        payload['format'] = schema
    if not _INFERENCE_SLOTS.acquire(blocking=False):
        raise LocalAIUnavailable('Local model busy')
    try:
        data = request_json('/api/chat', payload, timeout)
    finally:
        _INFERENCE_SLOTS.release()
    reply=data.get('message',{}).get('content') if isinstance(data.get('message'),dict) else None
    if not isinstance(reply,str) or not reply.strip():
        raise LocalAIUnavailable('Model returned an empty reply')
    return reply.strip()

def model_status(name):
    try:
        validate_model(name)
        models = request_json('/api/tags', timeout=3).get('models',[])
        tags = [m.get('name',m.get('model','')) for m in models if isinstance(m,dict)]
        return {'connected':True,'installed':name in tags or name+':latest' in tags,'models':tags[:30]}
    except LocalAIUnavailable:
        return {'connected':False,'installed':False,'models':[]}
