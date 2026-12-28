import {useStoreSettings} from '../store/StoreProvider'
export default function FloatingContact(){const s=useStoreSettings();return s.support_phone?<a aria-label="Call support" className="fixed bottom-20 right-4 bg-accent-700 text-white rounded-full p-3 z-40" href={'tel:'+s.support_phone}>Support</a>:null}
