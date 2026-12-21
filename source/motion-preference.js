/* The OS reduced-motion preference always overrides both workspace modes. */
const WESMotion = (() => {
  const key = 'wes.ui.motion.v1';
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new EventTarget();
  const valid = value => ['system','lively','reduce'].includes(value);
  let preference = 'system';
  try {
    const stored = WESScope.storage.getItem(key);
    if (valid(stored)) preference = stored;
  } catch {
    // Missing or inaccessible storage follows the system.
  }
  const reduced = () => preference === 'reduce' || system.matches;
  const lively = () => preference === 'lively' && !reduced();
  function apply() {
    const mode = reduced() ? 'reduce' : 'full';
    const root = document.documentElement;
    const style = lively() ? 'lively' : 'quiet';
    if (root.dataset.wesMotion === mode && root.dataset.wesMotionStyle === style && root.dataset.wesMotionPreference === preference) return;
    root.dataset.wesMotion = mode;
    root.dataset.wesMotionStyle = style;
    root.dataset.wesMotionPreference = preference;
    listeners.dispatchEvent(new Event('change'));
  }
  function set(value) {
    if (!valid(value)) return false;
    preference = value;
    let persisted = true;
    try { WESScope.storage.setItem(key,value); }
    catch { persisted = false; }
    apply();
    return persisted;
  }
  system.addEventListener('change',apply);
  apply();
  return Object.freeze({key,valid,get:()=>preference,reduced,lively,set,
    onChange:listener=>listeners.addEventListener('change',listener)});
})();
