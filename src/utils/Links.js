export const ValidateHref = (href, name) => {
  // Check the scheme before handing the original address to the browser.
  const address = typeof href === "string" ? href.replace(/[\s\u0000-\u001f\u007f]/g, "") : "";
  if (!address || (/^[^/?#]*:/.test(address) && !/^(?:https?|mailto):/i.test(address))) {
    throw new TypeError(`${name} Href must be a non-empty path, http:, https: or mailto: address.`);
  }

  return href;
};

export const IsPlainClick = (event) => !event.defaultPrevented && !(event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
