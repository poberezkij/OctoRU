export function storageGet(area, defaults) {
  return new Promise((resolve, reject) => {
    chrome.storage[area].get(defaults, (res) => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message || `storage.${area}.get_failed`));
        return;
      }
      resolve(res || defaults);
    });
  });
}

export function storageSet(area, obj) {
  return new Promise((resolve, reject) => {
    chrome.storage[area].set(obj, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message || `storage.${area}.set_failed`));
        return;
      }
      resolve();
    });
  });
}

export function storageRemove(area, keys) {
  return new Promise((resolve, reject) => {
    chrome.storage[area].remove(keys, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message || `storage.${area}.remove_failed`));
        return;
      }
      resolve();
    });
  });
}

// A service worker event can arrive while another handler is awaiting Chrome Storage.
// Chain whole transactions so read–modify–write operations see the latest committed value.
export function createOperationQueue() {
  let tail = Promise.resolve();
  return (operation) => {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  };
}
