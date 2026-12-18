import { CT } from "../CTFramework.js";
import { IsId, IsText } from "../utils/BrowseItems.js";

const html = CT.Html;

export const Steps = ({ Key, Label, Look = "list", Items = [] } = {}) => {
  if (Label !== undefined && !IsText(Label)) throw new TypeError("Steps Label must be a non-empty string.");
  if (!["list", "cards"].includes(Look)) throw new TypeError("Steps Look must be list or cards.");
  if (!Array.isArray(Items)) throw new TypeError("Steps Items must be an array.");

  const ids = new Set();
  for (const item of Items) {
    if (!IsId(item?.Id)) throw new TypeError("Steps items require a non-empty string or finite number Id.");
    if (ids.has(item.Id)) throw new TypeError(`Steps item Id must be unique. Duplicate Id ${JSON.stringify(item.Id)}.`);
    ids.add(item.Id);

    const content = item.Content;
    if (!IsText(content) && !Number.isFinite(content) && typeof content?.tag !== "string" && typeof content?.tag !== "function") {
      throw new TypeError("Steps item Content must be text, a template or a component view.");
    }
  }

  return {
    ...html`<ol class="ct-steps" role="list" ${CT.Attr("aria-label", Label)} ${CT.Attr("data-look", Look)}>
      ${Items.map((item, index) => ({
        ...html`<li class="ct-steps-item">
          <span class="ct-steps-number" aria-hidden="true">${index + 1}</span>
          <div class="ct-steps-content">${item.Content}</div>
        </li>`,
        key: item.Id,
      }))}
    </ol>`,
    key: Key,
  };
};
