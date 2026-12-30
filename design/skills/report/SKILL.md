---
name: report
description: Build a working React experiment with Apollo that lets a reader test a recommendation, compare alternatives and take the resulting plan back to their agent. Use for decisions, technical explanations, triage, debugging and performance analysis.
---

Follow the [design defaults](../design/SKILL.md). Read the [writing guide](../design/writing.md) before drafting any copy, including chart labels. Use [$mockup](../mockup/SKILL.md) for a design review with recorded choices. Answer simple lookups directly and honor explicit requests for static documents.

## When comparing solutions

Start with the decision in the reader’s words. For each independent choice, give competing solutions stable IDs and letters A, B, C in original order. Use the same letters and names in chat, results and copied plans. Name the action and what changes (“Refresh only the edited row” instead of “Stable rows”). Leave scenarios, measurements, implementation steps and reports without competing solutions unlettered.

Recommend one solution up front. State the deciding observation, the cost compared with the strongest alternative and what would change your mind. Distinguish measurements from assumptions. If the evidence is tied, explain the tie and propose the smallest test that would settle it.

Use the scaffold’s [OptionLabel](assets/OptionLabel.tsx) from the [comparison example](assets/comparison.tsx). Pass the original zero-based index, name and a reason only for the recommendation. This renders the same accent star as mockups. Keep the reason visible in the report too. Inspecting an alternative never changes the advice or records approval. Recompute conditional advice only when the underlying assumptions change.

## Build the experiment first

Start with the decision, a credible alternative and the evidence that could change your mind. Choose an action the reader can take and the specific consequence they should see. Design that interaction before looking at examples. Build it before writing the explanation.

Default to a React application with Vite+ and [ReportWorkspace](references/react.md). Deliver it as one offline HTML file. Use the full Apollo library, including optional imports, and compose your own views with React. No server is needed for React, local data or shared state between panels.

Start with a clean workspace. Run the [project script](scripts/create.mjs) from this skill with a new absolute path outside the user's repo.

```sh
node /path/to/report/scripts/create.mjs /path/to/investigation
cd /path/to/investigation
pnpm install
```

Build the report in `Report.tsx` using the user's actual data, assumptions and sources. Keep unrelated data and credentials out of the file. Use `pnpm dev` for iteration and `pnpm build` to produce `report.html`. Only build trusted code.

## Choose what appears in chat

When chat supports interactive previews, choose one view for the question in this turn.

- “What appears first?” Replay the sequence when order or timing matters.
- “How much faster?” Put comparable results on the same chart.
- “When does it help?” Let the reader adjust one input in a sentence and see where the answer changes.

Keep the result and its control together. Let the reader expand into the standalone report with the same inputs. Use the chat’s existing reply controls for follow-ups.

## Use examples for inspiration

These examples illustrate the level of interactivity to aim for. Borrow a detail, combine ideas or invent an entirely different experience. Choose the sections, components and interactions that fit the question. For instance, a report about conflicting edits could let the reader edit two copies of a note, reconnect them in either order and see which words survive.

Read whichever source files help. To reuse a whole example, optionally append its name to the project command. Replace its content and remove anything unrelated to the decision.

| Example                                 | What the reader should be able to do                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [performance](assets/performance.tsx)   | Replay the same workload against two implementations, inspect the critical moment and change the load until the advantage disappears. |
| [architecture](assets/architecture.tsx) | Remove a layer or cut a connection, follow the actual read path and see which output survives.                                        |
| [planning](assets/planning.tsx)         | Start with a recommended scope, add or remove real work, reveal blocked dependencies and copy a viable plan.                          |
| [debugging](assets/debugging.tsx)       | Trigger the failure, inspect the affected records and retry the action against the proposed fix.                                      |
| [comparison](assets/comparison.tsx)     | Change an input, compare both outcomes on the same scale and find the break-even point.                                               |
| [budget](assets/budget.tsx)             | Lock a constraint and move a fixed resource between competing uses to see which needs remain unmet.                                   |

See [the original streaming report](https://design.nakazawa.tech/report) and its [source](assets/streaming/Report.tsx). At 900 ms three panels appear early. At 90 ms both dashboards finish together. Show the affected interface or system itself, even for a text-heavy request. For a code review, let the reader try the behavior behind the diff. For a writing decision, show the resulting passage in context.

- **Experiment.** Let the reader change something meaningful and see the effect. The streaming example uses [replay, traces and milestones](assets/performance/Experiment.tsx). Use a shared clock and scales for comparable views. Use steps for reasoning or ordered snapshots. Add playback only when time explains the result. Start paused on a revealing frame, show a change promptly on Play and support seeking, pausing and replay. Aim for a meaningful visual change every 0.5–1 second. Label time scaling and preserve relative timing.
- **Evidence.** Connect the evidence to the experiment so readers can replay an observation or change the constraint. See how [linked charts, a break-even curve and recorded runs](assets/performance/Evidence.tsx) support different questions. Use ranked bars from zero for discrete results, lines for time and distributions for variability. Show exact values, units, sources, conditions, sample counts and limitations. Label simulations beside the result. Never invent measurements or fill missing observations with guesses.
- **Handoff.** When a next action follows, let the reader take their decision with them. The [checklist, dependency map and failure preview](assets/performance/Handoff.tsx) show how assumptions change the plan. Make copied instructions reflect the reader's current inputs, decision, blockers and checks. A preview or copied plan does not authorize changes.

Read the [interaction guide](../design/interactions.md) and relevant component docs in `node_modules/@nkzw/design/docs/components/`. A filmstrip, exploded view, editable simulation or original interactive visualization may work better than a chart.

## Make the decision visible

Lead with the recommendation, alternatives and tradeoff. Keep the primary control and its consequence together on the first desktop screen and immediately after the recommendation on phones. Keep the baseline visible, start from a useful case and provide reset. Give each independent decision its own experiment. Use one source of state for the input, preview, explanation and plan.

Keep the default section rail, which moves above the page on narrow screens. Use short links that describe the reader's task. Show evidence after the demo. Reserve disclosure for optional material such as raw logs. Keep the recommendation, controls, limitations and deciding evidence visible.

Use a [live app](references/live.md) for fresh server data or shared persistence. Use the [lightweight HTML generator](references/html.md) for a static document or a small standalone reference.

## Verify before handoff

Read the rendered report as a conversation with the person who asked. Start with what you would do and the concrete reason. Name sections after the question they answer. “Experiment”, “Evidence” and “Handoff” describe how to build a report and rarely help a reader navigate one. Cut any sentence that just narrates the controls.

Keep comparison labels at body size. Use Apollo’s default density and typography. Use SegmentedControl for short labels that fit and AdaptiveSelect when width varies. Scope styles to your own elements. Broad label, input or button rules can shift the controls inside Apollo components. Check the longest label and final option at the actual embedded width, including after resizing. Verify the star, letters, explanation and copied plan agree.

Open the built file offline. Follow the [demo checks](../design/SKILL.md#build-a-demo) at desktop and phone widths. Hide the prose mentally. Can you perform the task and see what changes in the interface, diagram, allocation or plan? Navigation, filtering, swapping static tables and revealing more text alone do not qualify.

Exercise a baseline, a credible competing case, the boundary or failure, and reset. Verify the downstream result and copied instructions after each change. Test range endpoints and long states. Check that the initial recommendation and evidence remain readable without JavaScript. Give the user the file or local link and one specific action with its expected result.
