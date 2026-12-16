export const FindScrollport = (root) => {
  const { body, documentElement } = root.ownerDocument;
  for (let ancestor = root.parentElement; ancestor && ancestor !== documentElement; ancestor = ancestor.parentElement) {
    // When the root's overflow is visible, the body's overflow applies to the viewport.
    if (ancestor === body && getComputedStyle(documentElement).overflowY === "visible") break;
    if (["auto", "scroll", "hidden", "overlay"].includes(getComputedStyle(ancestor).overflowY)) return ancestor;
  }

  return documentElement;
};
