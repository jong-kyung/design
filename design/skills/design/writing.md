# Writing for Apollo

Start with what the reader wants to do. Use “you” for a choice they can make and “we” when walking through an example together. Use the same words for the same thing in the interface, the walkthrough and the recommendation.

## Write the words people need

Use sentence case throughout. Preserve names, acronyms, code and quotes. Keep headings, subtitles and standalone copy to one sentence each.

Suppose someone is searching a project for files. A button should tell them what will change. An empty result should explain what they can try next. A failed search needs a different message.

| Where          | Vague                | Specific                              |
| -------------- | -------------------- | ------------------------------------- |
| Heading        | Search experience    | Find a file                           |
| Button         | Reset                | Clear filters                         |
| No matches     | Nothing here         | No files match “logo” in this folder. |
| Request failed | Something went wrong | We couldn’t search this folder.       |

When a useful action exists, offer it beside the message. “Search all folders” helps someone who found no matches. “Retry” makes sense when a request failed.

Cut redundant labels, branding and asides. Check the edges for filler like “Sample data”, “Try it” or “Saved locally”.

## Write it the way you would explain it

Imagine the reader is sitting next to you. What did you notice? What would you change? Say that first, using their words for the task. Keep the reasoning that helps them decide. Leave the instructions you followed out of the interface.

| Instead of                        | Try                                                                   |
| --------------------------------- | --------------------------------------------------------------------- |
| Evaluate the discovery experience | Which folder contains the file you want?                              |
| Option B improves scannability    | With the folder beside each result, you can tell the two files apart. |
| Explore the performance tradeoff  | Try the search with 10,000 files.                                     |
| The optimized approach wins       | The index saves 80 ms per search, but adds two seconds to startup.    |

Use the actual measurement, and say when a number comes from a model. If you don't have evidence, explain what you expect and how to test it. Skip the question or instruction when the control already makes the task obvious.

## Show what changes

Carry one example through the explanation. For a mockup, name the visible difference and tie your recommendation to the task. “Keep the folder path visible so you can tell two files named `index.ts` apart.”

For a report, give readers a way to test the claim. Let them search for `index.ts` with paths shown or hidden. Say what the comparison demonstrates and what would need evidence from users.

For documentation, put the task and API together in a heading like “Find a file with `Search`”. Give readers a working first example with imports. Name the file when switching between files. Show only what changes next and explain each value where it affects the screen.

## Estimate engineering work

Express effort only in lines of code, complexity and risk. Give a range when the scope is uncertain and state the assumption behind it. Never give a time estimate.

## Check the result

Follow the example from the beginning. Run commands, check links and try the states you describe. Read the rendered headings, controls and recommendation together. Cut repeats, generic praise and sentences that could describe any project. Check that the words still make sense after changing a setting or choosing a different option.
