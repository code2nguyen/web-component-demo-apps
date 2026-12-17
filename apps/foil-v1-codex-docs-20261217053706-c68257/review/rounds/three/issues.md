# Third-round verification

The clean copy was built against a fresh foil_review3 database. The suite passed 41 checks across desktop and 375px. Ana's first use on a phone ran alone after a second clean seed and passed in ana.txt. All seven business workflows and nine edge journeys passed on both viewports. The route and settings walks found no new serious or critical axe violations. The changed loading cue still appears for slow responses. The drawer was exercised by keyboard, mouse and emulated mobile interactions. The chart appeared at both sizes when scrolled into view. Search still matched the same 16 records for both café and cafe.

See score.txt for the 5,000-record comparison. Earlier failures and the independent isolated sheet and grid traces remain in rounds/two.

## Performance diagnosis

Under 4× slowdown, title input and cold load met all limits. The press filter took 400 ms and the drawer opened in 153.3 ms. Both exceeded the forced layout budget. The drawer animation still missed frame thresholds at 33.3 ms p95 with a worst-frame p95 of 183.2 ms. The delayed refresh cue reduced the longest frame, although refresh still queued the responsiveness probe for 95.4 ms at p95.

Opening Holds from a newly loaded Account page cost 315 ms p95 input delay. Using navigation links to return from Account with a populated queue preserved in memory passed at 95.6 ms. The extra isolated3.jsonl measurements show those warm transitions first. The second P5 entry mounts just a searchable c2-tree-select with ten branches of 20 leaves. It reproduced 273.8 ms input delay, a 249.9 ms frame and 272 ms INP without any application fetch. The isolated P6 entry updates a local output after 30 ms with this selector present. It reached 50.9 ms probe delay. The observer traverses the shadow DOM, so the isolated refresh cost includes measurement overhead. These experiments show a selector bottleneck but cannot assign the entire refresh or drawer miss to it. See acceptance/tests/isolated.spec.js and the prior round's isolated sheet test.
