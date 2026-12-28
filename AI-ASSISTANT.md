# Ibn E Zafar — Local AI assistant v2

## What you get

A redesigned React chat panel integrated into the existing storefront, with a Django-controlled local language model, real catalog tools, private order lookup, multilingual support, approved FAQ, customer conversation memory, and a human support inbox. No paid external AI API is required.

The default **Qwen3 4B** model (Ollama tag `qwen3:4b`) uses an Apache 2.0 license. The standard 4B quantization is approximately 2.5 GB of model weights. You must download the model separately; it is deliberately not inside the project ZIP. No model service is installed in this ZIP.

## 1. Install the free local model

Install Ollama from its official site: https://ollama.com/download

**Linux/macOS** — if Ollama isn't already running:
```bash
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 ollama serve
```

**Windows PowerShell** — if Ollama isn't already running:
```powershell
$env:OLLAMA_NO_CLOUD="1"
$env:OLLAMA_HOST="127.0.0.1:11434"
ollama serve
```

If your installed Ollama app or background service is already running, do not start a duplicate server. Instead, disable cloud features using its server configuration (merge `"disable_ollama_cloud": true` into `~/.ollama/server.json`, or configure the service environment with `OLLAMA_NO_CLOUD=1`) and restart it. See https://docs.ollama.com/faq.

In another terminal:
```bash
ollama pull qwen3:4b
ollama list
```

If your laptop is resource constrained, you may choose `qwen3:1.7b` instead: pull that tag and set the exact same tag in Django Admin. Smaller models may produce less accurate answers. CPU-only inference can be slow; memory usage exceeds model-file size during inference. Try the 4B model first if your hardware supports it. The initial download requires internet; after downloading, inference can work locally with cloud features disabled. No API key is needed.

## 2. Start the complete marketplace

Extract the ZIP; enter its `Ibnzafar-Commerce` folder. On Linux:
```bash
bash setup-local.sh
```

Or run the cross-platform commands documented in README.md. When upgrading an existing database, back it up and run migrations and `python manage.py seed_assistant` rather than rerunning the entire setup script. The seeding command won't overwrite edited knowledge articles or assistant settings.

Open:
- Store: http://127.0.0.1:8000/
- Admin: http://127.0.0.1:8000/admin/

In **Django Admin → Chatbot → AI assistant settings**, open the configuration record. Set the mode to Local AI, choose the installed model (default qwen3:4b), save, then use **Check local model**. That checks whether Ollama is reachable and that the chosen tag is installed; it doesn't run a generation. To test an actual generation, ask the storefront assistant “Explain gravity in simple words” and confirm it displays “Local AI response.”

If Django is running in a private container/VM and Ollama on a different machine, set `OLLAMA_BASE_URL` in `backend/.env` to the trusted private IP and port. The server-side address is intentionally deployment configuration rather than a customer-editable field. Restrict firewall access; do not expose unprotected Ollama endpoints to the public internet. Local model names with cloud tags are rejected by the backend.

## 3. Admin control center

| Django model | What admins control |
|---|---|
| AI assistant settings | Enable/disable chat; choose local AI/catalog-only mode and installed model tag; turn general questions, product search, order lookup, and ticket escalation on/off; greetings in English, Urdu, Roman Urdu; quick prompts; staff tone guidance; memory depth; search result count; token/time limits; conversation retention |
| Knowledge articles | Write the approved FAQ in any supported language; set keywords, priority, publish/unpublish. Drafts are not exposed to customers. |
| Conversations | View stored conversations and delete them if required. Customer messages are not editable via the standard chat UI. |
| Chat messages | Inspect stored messages, mode, timestamps, and result metadata. |
| Support tickets | Review requests, set status to open/in progress/resolved, enter staff reply. Customer sees the reply when refreshing or reopening chat. |
| Products, Orders, Store settings | The chatbot reads current published products, actual discounted prices and stock, each authenticated customer's own order records, enabled payment methods, shipping charges and published return policy. |

Store Admin's homepage includes conversation, open-ticket, and assistant status cards. Assign assistant permissions only to authorized staff.

## 4. Sample customer scenarios

- **General:** “Explain photosynthesis in simple words.” Local model answers in natural language when it is available.
- **Live catalog:** “Find headphones under Rs 5000.” Shows matching active products with actual price, stock and links; no invented items.
- **Comparison:** “Compare headphones and handbag.” Shows live catalog cards with price, stock, details and the lowest listed price among results.
- **Context:** “Find headphones” then “Under 5000.” Previous conversation context helps refine the search.
- **Roman Urdu:** “Mujhe headphones 5000 se kam chahiye.”
- **Urdu:** “ہیڈ فون 5000 سے کم دکھائیں”
- **Private tracking:** “Track my order.” Sign in first; the assistant only queries the authenticated user's own orders.
- **Policy:** “What are the shipping charges?” Retrieves Admin-controlled shipping cost and threshold.
- **Knowledge:** “How do I create an account?” Retrieves a published starter FAQ, editable by staff.
- **Human support:** “Talk to support.” Open the ticket form, enter the issue and (for guests) email, submit. Staff can reply in Django Admin. Reopen or refresh chat to view the response.

Catalog and policy facts are resolved on the server. The model cannot execute arbitrary SQL, access another customer's order, place orders, change prices, or verify payments.

## 5. Privacy and maintenance

Messages are saved in Django. Signed-in conversations are accessible only to the owning account; guests use a random token stored in the browser tab's session storage. The client never supplies trusted model conversation history. Chat memory is bounded by configurable turns and context size. Order-result and support-ticket data are excluded from model history. Guests should not send secrets or payment details. The model is local, but authorized staff can inspect stored messages: tell customers this in your privacy policy.

Users can delete the current conversation (including linked messages/tickets). Staff can set a retention period; schedule the cleanup command daily on your own host:
```bash
python manage.py purge_chat_history --dry-run
python manage.py purge_chat_history
```
Expired conversations are inaccessible immediately; the command removes stored records. Keep backups/retention policies aligned with your business obligations.

The chat endpoints limit message size and request rate, and the local model transport uses bounded timeouts, rejects redirections and cloud tags, and limits concurrent model calls per Django process. On a public site configure a shared rate-limit cache, worker/timeouts, SSL, firewall, appropriate privileges, monitoring and a dedicated private inference service. Do not treat a development server as production-ready.

## 6. No recurring AI API subscription

The local software and default model do not require paid inference API access. They still require your own functioning computer/server, storage, memory, electricity, and network for the initial download. A hosted public site must have a reachable private machine running Ollama whenever you want general AI responses. Typical free web-host tiers may not have the resources or persistent runtime needed for this model. The project continues to offer live catalog, policy, order lookup, approved FAQ and support tickets when Ollama is unavailable. General questions show an honest fallback instead of inventing answers.

A small local model is not guaranteed to answer every question correctly. It has no live internet search or currency/current-news data source. Staff-authored policy text is shown verbatim (even if written in English); use multilingual knowledge articles and greetings for reviewed translations.

## 7. Validation

```bash
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test orders chatbot
```

There are 14 existing commerce tests and 29 new chatbot tests, including configuration controls, product search/discount/stock, comparison, Urdu and Roman Urdu retrieval, context follow-ups, private orders, protected conversations, knowledge articles, ticket submission and staff replies, deletion/retention, throttling, model protocol and fallback. The AI protocol is tested using simulated Ollama responses, not a downloaded model. A production React build is included. Real inference and live browser/device testing still need to be performed on a computer with Ollama installed.

Official references:
- Ollama model: https://ollama.com/library/qwen3:4b
- Local-only mode: https://docs.ollama.com/faq
- Local API: https://docs.ollama.com/api/chat
