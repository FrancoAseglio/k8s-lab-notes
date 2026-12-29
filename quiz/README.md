# 🧠 Kubernetes Lab Quiz

An interactive quiz for the labs in this repository. It includes true/false,
multiple choice, matching, kubectl command and Kubernetes manifest questions,
plus a searchable study mode. Plain HTML, CSS and JavaScript. **No build step or
npm install.**

## Run it

Run `make quiz` from the root of the repository, or open [`index.html`](index.html) directly in a browser. The quiz and question
data use classic JavaScript files, so no local server or package installation
is needed. It also works on GitHub Pages when published with the repository.

An internet connection is only needed for the Google Fonts; the page falls back
to system fonts when offline.

## Topics

The 141 questions are grouped into nine selectable modules covering all 29 labs:

1. Kubernetes foundations
2. Pods and Deployments
3. Services, DNS and Ingress
4. Persistent storage
5. Configuration and Secrets
6. StatefulSets
7. Identity, access and admission
8. The Kubernetes API and extensions
9. STRIDE and real-world security

Every run shows the questions in a new random order, and shuffles the
multiple-choice answers and the matching pairs, so you learn the content
rather than the positions.

Choose **Browse Question Index** to search and filter the same questions by
topic or knowledge type. Answers and explanations stay hidden until opened.
Before starting an assessment, select the difficulty levels and topics to
include. Use the top-left icon during a quiz to return home; you'll be asked to
confirm before your progress is discarded.

## Add questions

Add a question object to an existing module in `js/questions/`. The question
data is loaded by the script tags near the end of `index.html`.

| Field | Types | Notes |
|---|---|---|
| `type` | all | `tf`, `mcq`, `match`, `command`, `artifact` |
| `difficulty` | all | `Easy`, `Intermediate`, `Advanced` |
| `assessmentArea` | all | `fundamentals`, `artifact-application`, or `repo-recall` |
| `prompt`, `explanation` | all | Required |
| `source` | all | Optional repository-relative path; shown as a GitHub link in review |
| `correct` | `tf`, `mcq` | Boolean, or the zero-based correct option index |
| `options` | `mcq` | 2–9 answer strings |
| `pairs` | `match` | 2–6 `{ "left", "right" }` pairs |
| `acceptedAnswers`, `canonicalAnswer` | `command` | Accepted command spellings and the displayed canonical answer |
| `checks`, `canonicalAnswer` | `artifact` | 3–12 rubric checks and a complete example manifest |

Malformed questions are skipped and listed in a warning on the start screen.
JavaScript syntax errors appear in the browser console.

## Question-writing notes

- Base questions on the actual lab instructions and manifests, and set `source`
  to the relevant repository path.
- Use `fundamentals` for transferable Kubernetes concepts,
  `artifact-application` for manifest interpretation or authoring, and
  `repo-recall` for this repository's names and procedures.
- For commands, include reasonable equivalent spellings in `acceptedAnswers`.
- Explain why an answer is correct; explanations are shown after answering and
  in the review and study screens.
- Artifact checks are pattern-based, not a YAML parser. Provide a complete
  model manifest, and avoid treating formatting differences as correctness.

## Structure

```text
quiz/
├── index.html
├── README.md
├── css/                    # theme and screen styles
└── js/
    ├── questions/          # bundled question data
    ├── answers/            # renderers for each question type
    ├── data/               # question validation and loading
    └── screens/            # start, quiz, study and results screens
```
