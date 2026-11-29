// Shared by the generated install page and its path-encoding checks.
export function createInstallUrl(pageUrl, pluginName = 'trpgline-hello') {
  const page = new URL(pageUrl);
  if (page.protocol !== 'file:' || page.hostname) {
    throw new Error('Extract the complete ZIP to a local folder, then open INSTALL.html from that folder.');
  }
  let marketplacePath = decodeURIComponent(new URL('./.agents/plugins/marketplace.json', page).pathname);
  if (/^\/[a-z]:\//i.test(marketplacePath)) {
    marketplacePath = marketplacePath.slice(1).replaceAll('/', '\\');
  }
  return `codex://plugins/${encodeURIComponent(pluginName)}?marketplacePath=${encodeURIComponent(marketplacePath)}`;
}
