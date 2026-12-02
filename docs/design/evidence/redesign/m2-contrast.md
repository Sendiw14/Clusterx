### Required pairs

| Kind | Foreground token | Hex | Background token | Hex | Ratio | Required | Result | Use |
|---|---|---|---|---|---|---|---|---|
| text | `color-ink` | #0E1113 | `color-paper` | #FFFFFF | 18.95 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-chart` | #F3F5F6 | 17.33 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-signal-tint` | #FFF0E8 | 17.04 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-ok-tint` | #E3F3EE | 16.53 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-hold-tint` | #FAF0CC | 16.60 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-fault-tint` | #FCE8EE | 16.17 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-idle-tint` | #ECEFF1 | 16.41 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink-2` | #434A50 | `color-paper` | #FFFFFF | 9.00 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-chart` | #F3F5F6 | 8.23 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-signal-tint` | #FFF0E8 | 8.09 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-ok-tint` | #E3F3EE | 7.85 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-hold-tint` | #FAF0CC | 7.88 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-fault-tint` | #FCE8EE | 7.68 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-idle-tint` | #ECEFF1 | 7.79 | 4.5:1 | PASS | secondary text |
| text | `color-ink-3` | #586067 | `color-paper` | #FFFFFF | 6.39 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-ink-3` | #586067 | `color-chart` | #F3F5F6 | 5.85 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-ink-3` | #586067 | `color-idle-tint` | #ECEFF1 | 5.54 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-signal-ink` | #B23600 | `color-paper` | #FFFFFF | 6.14 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-signal-ink` | #B23600 | `color-chart` | #F3F5F6 | 5.61 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-signal-ink` | #B23600 | `color-signal-tint` | #FFF0E8 | 5.52 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-ok` | #006B52 | `color-paper` | #FFFFFF | 6.51 | 4.5:1 | PASS | succeeded, online |
| text | `color-ok` | #006B52 | `color-chart` | #F3F5F6 | 5.95 | 4.5:1 | PASS | succeeded, online |
| text | `color-ok` | #006B52 | `color-ok-tint` | #E3F3EE | 5.68 | 4.5:1 | PASS | succeeded, online |
| text | `color-hold` | #745700 | `color-paper` | #FFFFFF | 6.76 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-hold` | #745700 | `color-chart` | #F3F5F6 | 6.18 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-hold` | #745700 | `color-hold-tint` | #FAF0CC | 5.92 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-fault` | #A80F3C | `color-paper` | #FFFFFF | 7.50 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-fault` | #A80F3C | `color-chart` | #F3F5F6 | 6.86 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-fault` | #A80F3C | `color-fault-tint` | #FCE8EE | 6.40 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-on-ink` | #FFFFFF | `color-ink` | #0E1113 | 18.95 | 4.5:1 | PASS | text on filled buttons (primary, destructive) |
| text | `color-on-ink` | #FFFFFF | `color-fault` | #A80F3C | 7.50 | 4.5:1 | PASS | text on filled buttons (primary, destructive) |
| text | `color-ink` | #0E1113 | `color-signal` | #FF4F00 | 5.75 | 4.5:1 | PASS | ink on signal (only if ever needed) |
| non-text | `color-edge` | #747D84 | `color-paper` | #FFFFFF | 4.19 | 3:1 | PASS | control borders, trace lanes |
| non-text | `color-edge` | #747D84 | `color-chart` | #F3F5F6 | 3.83 | 3:1 | PASS | control borders, trace lanes |
| non-text | `color-focus` | #0E1113 | `color-paper` | #FFFFFF | 18.95 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-chart` | #F3F5F6 | 17.33 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-signal-tint` | #FFF0E8 | 17.04 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-ok-tint` | #E3F3EE | 16.53 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-hold-tint` | #FAF0CC | 16.60 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-fault-tint` | #FCE8EE | 16.17 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-idle-tint` | #ECEFF1 | 16.41 | 3:1 | PASS | focus outline |
| non-text | `color-on-ink` | #FFFFFF | `color-ink` | #0E1113 | 18.95 | 3:1 | PASS | inner focus ring on ink fills |
| non-text | `color-signal` | #FF4F00 | `color-paper` | #FFFFFF | 3.30 | 3:1 | PASS | lease stroke, mark |
| non-text | `color-signal` | #FF4F00 | `color-chart` | #F3F5F6 | 3.01 | 3:1 | PASS | lease stroke, mark |
| non-text | `color-ok` | #006B52 | `color-paper` | #FFFFFF | 6.51 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ok` | #006B52 | `color-chart` | #F3F5F6 | 5.95 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-hold` | #745700 | `color-paper` | #FFFFFF | 6.76 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-hold` | #745700 | `color-chart` | #F3F5F6 | 6.18 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-fault` | #A80F3C | `color-paper` | #FFFFFF | 7.50 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-fault` | #A80F3C | `color-chart` | #F3F5F6 | 6.86 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ink-3` | #586067 | `color-paper` | #FFFFFF | 6.39 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ink-3` | #586067 | `color-chart` | #F3F5F6 | 5.85 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ok` | #006B52 | `color-ok-tint` | #E3F3EE | 5.68 | 3:1 | PASS | glyph on its tint |
| non-text | `color-hold` | #745700 | `color-hold-tint` | #FAF0CC | 5.92 | 3:1 | PASS | glyph on its tint |
| non-text | `color-fault` | #A80F3C | `color-fault-tint` | #FCE8EE | 6.40 | 3:1 | PASS | glyph on its tint |
| non-text | `color-ink-3` | #586067 | `color-idle-tint` | #ECEFF1 | 5.54 | 3:1 | PASS | idle glyph on its tint |

### Measured and deliberately rejected for the stated use

| Foreground | Hex | Background | Hex | Ratio | Needs | Result | Decision |
|---|---|---|---|---|---|---|---|
| `color-signal` | #FF4F00 | `color-paper` | #FFFFFF | 3.30 | 4.5:1 | FAIL | orange is graphics only; text about the lease uses color-signal-ink |
| `color-on-ink` | #FFFFFF | `color-signal` | #FF4F00 | 3.30 | 4.5:1 | FAIL | white on orange fails; nothing sets text on signal |
| `color-rule` | #D8DDE0 | `color-paper` | #FFFFFF | 1.37 | 3:1 | FAIL | decorative divider only; never the only edge of a control |
| `color-signal` | #FF4F00 | `color-signal-tint` | #FFF0E8 | 2.96 | 3:1 | FAIL | orange glyph on its own tint is 2.96: the running pill sits on paper with an edge border instead |

Pairs checked: 56 required (56 pass, 0 fail); 4 documented rejections.
