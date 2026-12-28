# Lineage links

Each entry has four link fields. Each holds entry names separated by `; `, spelled exactly as the entry's `name`.

| Field | Meaning |
| --- | --- |
| `parent_of`, `child_of` | "Belongs to": the child is a part, version or member of the parent. |
| `derived_from` | "Historically came from": the source came first and the entry drew on it. |
| `siblings` | Peers: alternatives or close neighbors, with neither link above between them. |

Rules:

- Parent/child links and sibling links appear on both entries. `derived_from` is recorded only on the later entry.
- A pair can be both parent/child and derived.
- A pair with a parent/child or derived link is not also listed as siblings.
- A source must be older than what is derived from it. A child can be older than its parent, because a field can take in earlier work.
- Leave a field blank when no link is supported.
