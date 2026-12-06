export const GITHUB_TAB_PATTERNS = ['https://github.com/*', 'https://gist.github.com/*'];

export function parseGitHubUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    return ['github.com', 'gist.github.com'].includes(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

export function broadcastToGitHubTabs(message) {
  chrome.tabs.query({ url: GITHUB_TAB_PATTERNS }, (tabs) => {
    if (chrome.runtime.lastError) return;
    for (const tab of tabs || []) {
      if (!Number.isInteger(tab.id)) continue;
      chrome.tabs.sendMessage(tab.id, message, () => void chrome.runtime.lastError);
    }
  });
}

export async function setBadge(isEnabled) {
  try {
    if (chrome.action?.setBadgeText) {
      await chrome.action.setBadgeText({ text: '' });
    }
    if (chrome.action?.setTitle) {
      await chrome.action.setTitle({
        title: isEnabled ? 'OctoRU — GitHub на русском (включено)' : 'OctoRU — GitHub на русском (выключено)'
      });
    }
  } catch (e) {
  }
}
