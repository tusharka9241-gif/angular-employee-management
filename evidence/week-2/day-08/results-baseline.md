| # | Version | Scenario | Rows | Time (ms) | Expensive calls | DOM nodes added | DOM nodes removed | Clock ticks |
|---|---|---|---|---|---|---|---|---|
| 1 | baseline | Refresh data (new objects, same ids) | 2000 | 248 | 2000 | 2000 | 2000 | — |
| 2 | baseline | Refresh data (new objects, same ids) | 2000 | 345 | 2000 | 2000 | 2000 | — |
| 3 | baseline | Refresh data (new objects, same ids) | 2000 | 367 | 2000 | 2000 | 2000 | — |
| 4 | baseline | One extra change-detection tick | 2000 | 21 | 2000 | 0 | 0 | — |
| 5 | baseline | Select next row (list input changes) | 2000 | 19 | 2000 | 0 | 0 | — |
| 6 | baseline | Select next row (list input changes) | 2000 | 18 | 2000 | 0 | 0 | — |
| 7 | baseline | Select next row (list input changes) | 2000 | 18 | 2000 | 0 | 0 | — |
| 8 | baseline | Clock ticking for 3 s | 2000 | 3037 | 60000 | 0 | 0 | 30 |