# Visual fixes after actual screenshots
1. Reduced motion base stylesheet set transition-duration globally, creating inherited all-property transitions on slides and delayed visibility. Preserved required base CSS; overrode slide transitions and reduced-motion transitions in authored layer. Browser reproduced previous active slide opacity 1 with transition0.2s after active class changed; fixed.
2. Frontend Design block padding shorthand reset .wrap side gutters to0. Replaced with padding-block, preserving shared inline gutters.
3. Added page footer overlap check beyond viewport bounds. Tightened h2 and recommendation block rhythm while retaining26px+ body text at1920. Slides2,4,5 previously approached footer; fixed by source spacing.
4. Gallery screenshot uses contain for wide final card so whole report can be inspected.
Final validation and real screenshot recapture recorded separately.
