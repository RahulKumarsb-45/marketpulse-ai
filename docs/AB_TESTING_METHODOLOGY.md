# A/B Testing Methodology & Limitations

## Randomized A/B Tests vs. Observational Comparisons
- If variants span multiple marketing channels (`distinctChannels > 1`) or use `Channel Strategy Test`, MarketPulse AI flags `isObservationalComparison = true` and warns that results are observational rather than randomized causal proof.
- Repeated daily observations from non-unique users violate independence; observations are treated as aggregate counts without claiming user-level deduplication unless the reporting source guarantees it.

## Statistical vs. Business Significance
- A statistically significant p-value (`p < α`) indicates the observed difference is unlikely under the null hypothesis—it does not guarantee practical business impact, positive contribution margin, or future performance.
