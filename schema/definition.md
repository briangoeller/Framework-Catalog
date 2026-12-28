# What counts as a framework

A framework is a set of named parts, and the relations between them, that a person can apply to a case to get a structured reading of it, and that changes what they conclude or do next.

## The four tests

An entry is a framework only if all four are met.

1. **Structure.** It has named parts and says how they relate. A single idea is not enough.
2. **Relevance.** It says what to look at in a case and, by omission, what to ignore.
3. **Portability.** Someone other than its author can apply it to cases it was not built from, and at least one real use outside the original cases exists.
4. **Consequence.** You can state a conclusion or decision that would differ without it.

A proper name is a hint, not a test: Brooks' Law has one and is not a framework.

## Choosing `type`

The catalog also holds things that are not frameworks. Ask in order; the first yes decides.

| Step | Question | `type` |
| --- | --- | --- |
| 1 | Does an issuer maintain it, either as a formal standard or because law, audit, certification or contract requires it? Training certificates alone do not count. | `standard` |
| 2 | Is it a field, school or tradition holding several frameworks, theories or techniques that can be used on their own? | `body_of_knowledge` |
| 3 | Is it mainly something you do or fill in? | `tool` (you fill it in, draw it or score with it), `technique` (a procedure or rule you apply), `practice` (a routine or way of working you keep up) |
| 4 | Does it mainly explain or predict a general pattern, or argue a general position, rather than give a reading of one case? | `theory` |
| 5 | Does it meet all four tests? | `framework` |
| 6 | None of the above | Does not belong; propose retiring it |

When an entry fits two types, choose by its main use.

| Entry | `type` | Why |
| --- | --- | --- |
| Cynefin Framework | framework | Places a situation in a domain and changes the response |
| Theory of Evolution by Natural Selection | theory | Explains a general pattern |
| Capital Asset Pricing Model | framework | Derived from theory, but gives a required return for one asset |
| Big Five, Myers-Briggs Type Indicator | framework | Both give a structured profile of one person. They differ in evidence, not type |
| PMBOK Guide | standard | Issued, revised and tied to certification, despite "body of knowledge" in its name |
| Austrian School | body_of_knowledge | Holds several separate theories |
| Regression Analysis | technique | A procedure |

## Origin and evidence

Two planned fields, not yet filled. Where an idea came from and whether it holds up are separate questions.

| Field | Values |
| --- | --- |
| `origin` | observation, theory, practice, design, issued, tradition |
| `evidence` | supported, mixed, tested and weak, little outside testing, not applicable |

`evidence` is "not applicable" where the entry makes no testable claim. Each value needs an outside source, under the same rule as a `high` rating in `confidence.md`.
