Transform the dialog information in @src/app/player-data.ts into a graphviz dot file.

Create a node of each npcText, each *individual* playerChoice, and each unlock action. Align the nodes so the tree start at the top and goes down the page.

Don't run any script to parse the input, but prefer to just generate the graph directly.

Keep unnecessary IDs out of the graphviz file so that it's easy to edit -- only keep player names, and the tactic IDs.

Output the graph as a svg file.