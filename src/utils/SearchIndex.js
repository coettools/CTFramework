import { SearchTerms } from "./ComboboxSearch.js";
import { IsSearchId, ValidateSearchItem, ValidateSearchRecord } from "./SearchResults.js";

const accents = /\p{M}/gu;
const separators = /[^\p{L}\p{N}]+/u;
const Fold = (text) => (/[^\x00-\x7f]/.test(text) ? text.normalize("NFD").replace(accents, "") : text).toLowerCase();

const IndexEntry = (item, ids) => {
  ValidateSearchItem(item, ids);
  if (!IsSearchId(item.Group)) throw new TypeError("Search entries require a Group Id.");
  const { Keywords = [], Text = "", Boost = 0 } = item;
  if (!Number.isFinite(Boost)) throw new TypeError("Search entry Boost must be a finite number.");
  if (typeof Text !== "string") throw new TypeError("Search entry Text must be a string.");
  const keywords = Array.isArray(Keywords) ? Keywords.join(" ") : Keywords;
  if (typeof keywords !== "string" || (Array.isArray(Keywords) && Keywords.some((keyword) => typeof keyword !== "string"))) {
    throw new TypeError("Search entry Keywords must be a string or an array of strings.");
  }

  const label = Fold(item.Label);
  const keys = Fold(keywords);

  return { item, label, keys, text: Fold(Text), words: label.split(separators), aliases: keys ? keys.split(separators) : [], boost: Boost };
};

const IndexSynonyms = (synonyms) => {
  if (!synonyms || typeof synonyms !== "object" || Array.isArray(synonyms)) throw new TypeError("Search Synonyms must map words to text.");
  const words = new Map();
  for (const [key, value] of Object.entries(synonyms)) {
    if (!key || /\s/.test(key) || typeof value !== "string" || !value.trim()) throw new TypeError("Each search synonym must map one word to non-empty text.");
    words.set(Fold(key), SearchTerms(Fold(value)));
  }

  return words;
};

const Queries = (query, synonyms) => {
  const terms = SearchTerms(Fold(query));
  const queries = [{ terms, phrase: terms.join(" ") }];
  if (terms.some((term) => synonyms.has(term))) {
    const expanded = terms.flatMap((term) => synonyms.get(term) ?? term);
    queries.push({ terms: expanded, phrase: expanded.join(" ") });
  }

  return queries;
};

const StartsWord = (words, term) => {
  for (const word of words) {
    if (word.startsWith(term)) return true;
  }

  return false;
};

const Rank = (entry, { phrase, terms }) => {
  if (entry.label === phrase) return 1;
  if (entry.label.startsWith(phrase)) return 2;

  let rank = 3;
  for (const term of terms) {
    if (entry.label.includes(term)) {
      if (rank === 3 && !StartsWord(entry.words, term)) rank = 4;
    } else if (entry.keys.includes(term)) rank = Math.max(4, rank);
    else if (entry.text.includes(term)) rank = 5;
    else return Infinity;
  }

  return rank;
};

// At most two edits. Skip the common prefix, then try only edits that can still reach the target length.
const WithinEdits = (word, term, left, right, remaining) => {
  const difference = word.length - left - (term.length - right);
  if (Math.abs(difference) > remaining) return false;
  while (left < word.length && word[left] === term[right]) {
    left++;
    right++;
  }

  if (left === word.length || right === term.length) return true;
  if (!remaining) return false;

  const next = remaining - 1;

  return (
    WithinEdits(word, term, left + 1, right + 1, next) ||
    (word[left] === term[right + 1] && word[left + 1] === term[right] && WithinEdits(word, term, left + 2, right + 2, next)) ||
    WithinEdits(word, term, left + 1, right, next) ||
    WithinEdits(word, term, left, right + 1, next)
  );
};

const NearWord = (words, term) => {
  const limit = term.length >= 8 ? 2 : 1;
  for (const word of words) {
    if (WithinEdits(word, term, 0, 0, limit)) return word;
  }

  return null;
};

const NearMatch = (entry, terms) => {
  for (const term of terms) {
    if (entry.label.includes(term) || entry.keys.includes(term)) continue;
    if (term.length < 4 || !(NearWord(entry.words, term) || NearWord(entry.aliases, term))) return false;
  }

  return true;
};

const Compare = (first, second) => first.rank - second.rank || second.entry.boost - first.entry.boost;

const AddMatch = (group, entry, rank, terms, limit) => {
  group.total++;
  const matches = group.matches;
  if (matches.length === limit) {
    const last = matches[limit - 1];
    if (rank > last.rank || (rank === last.rank && entry.boost <= last.entry.boost)) return;
  }

  const match = { entry, rank, terms };
  let at = matches.length;
  while (at && Compare(match, matches[at - 1]) < 0) at--;
  matches.splice(at, 0, match);
  if (matches.length > limit) matches.pop();
};

// Only the displayed items need highlight ranges. Convert folded offsets back to the original UTF-16 label.
const MarkedItem = ({ entry, terms, rank }) => {
  const { item, label } = entry;
  const ranges = [];
  for (const term of terms) {
    const word = rank === 6 && !label.includes(term) && term.length >= 4 ? NearWord(entry.words, term) : term;
    if (!word) continue;
    const start = label.indexOf(word);
    if (start >= 0) ranges.push([start, start + word.length]);
  }

  const match = [];
  for (const range of ranges.sort((a, b) => a[0] - b[0])) {
    const previous = match.at(-1);
    if (previous && previous[1] > range[0]) previous[1] = Math.max(previous[1], range[1]);
    else match.push(range);
  }

  if (label.length !== item.Label.length) {
    const offsets = [0];
    let offset = 0;
    for (const character of item.Label) {
      offset += character.length;
      const length = Fold(character).length;
      if (!length) offsets[offsets.length - 1] = offset;
      for (let i = 0; i < length; i++) offsets.push(offset);
    }

    for (const range of match) {
      range[0] = offsets[range[0]];
      range[1] = offsets[range[1]];
    }
  }

  return { ...item, Match: match };
};

const FindGroups = (groups, queries, limit) => {
  const results = [];
  let tryTypos = queries.some(({ terms }) => terms.some((term) => term.length >= 4));
  for (const group of groups) {
    const result = { group, matches: [], total: 0, unmatched: [] };
    results.push(result);
    for (const entry of group.entries) {
      let rank = Infinity;
      let terms;
      for (const query of queries) {
        const score = Rank(entry, query);
        if (score < rank) {
          rank = score;
          terms = query.terms;
        }
      }

      if (rank === Infinity) {
        if (tryTypos) result.unmatched.push(entry);
        continue;
      }
      if (rank < 5) tryTypos = false;
      AddMatch(result, entry, rank, terms, limit);
    }
  }

  // Never displace a literal match. A text-only result can coexist with suggestions.
  if (tryTypos) {
    for (const result of results) {
      for (const entry of result.unmatched) {
        for (const { terms } of queries) {
          if (!NearMatch(entry, terms)) continue;
          AddMatch(result, entry, 6, terms, limit);
          break;
        }
      }
    }
  }

  return results
    .filter((result) => result.total)
    .sort((first, second) => Compare(first.matches[0], second.matches[0]))
    .map(({ group, matches, total }) => ({ Id: group.id, Label: group.label, Total: total, Items: matches.map(MarkedItem) }));
};

export const CreateSearchIndex = (entries, { Groups = [], Synonyms = {}, MaxPerGroup = 5 } = {}) => {
  if (!Array.isArray(entries) || !Array.isArray(Groups)) throw new TypeError("Search entries and Groups must be arrays.");
  if (!Number.isSafeInteger(MaxPerGroup) || MaxPerGroup < 1) throw new TypeError("Search MaxPerGroup must be a positive integer.");
  const synonyms = IndexSynonyms(Synonyms);
  const groups = new Map();
  const groupIds = new Set();
  for (const group of Groups) {
    ValidateSearchRecord(group, groupIds, "Search group");
    groups.set(group.Id, { id: group.Id, label: group.Label, entries: [] });
  }

  const ids = new Set();
  for (const item of entries) {
    const entry = IndexEntry(item, ids);
    const id = item.Group;
    if (!groups.has(id)) groups.set(id, { id, label: String(id), entries: [] });
    groups.get(id).entries.push(entry);
  }

  return {
    Find(query) {
      if (typeof query !== "string") throw new TypeError("Search query must be a string.");
      if (!query.trim()) return [];

      return FindGroups(groups.values(), Queries(query, synonyms), MaxPerGroup);
    },
  };
};
