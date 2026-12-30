/* Feature flags: the one place that says which ways of making a game are reachable from the app (decision 0099).

   There is one way to make a game: the picture maker (Create: pick pictures, no typing, no AI), for everyone, children included.
   The other two are built and tested but hidden - nothing in the app links to them while the flag is false. Turning one on
   brings its entry points back; the code, its pages and its tests are kept.

     CREATE_PRO      Create Pro (grown-up creators, Claude Code): its page and tab, "Open in Claude Code", the Creator app mode (Settings'
                     Mode switch, ORLIS_MODE=creator, ?mode=creator), the Connect Claude Code walkthrough on joining, and the TV's
                     listening for "Test on the TV" (services/tvwatch.js). The server's endpoints stay (stamp-protected, 0090).
     GIFTS           The weekly gifts (0106, 0107; hidden by 0109 until Phase 2): Home's gifts row, the present that floats into a round, the unwrap
                     after the results, every gift call to the server (GET /api/gifts, the wardrobe unlock), and the accessory tiles in Customise
                     Cubo (the colour row stays: Cubo's face still opens it). The week's picks on the server, the 30 accessories and their tests stay.
     REQUEST_A_GAME  "Request a game": a typed idea sent to the owner's maker worker (server/src/requests.js). It left the app's Create
                     tab with 0056; this is the switch for any button that brings it back.

   It is an object (not two constants) so a test can turn a flag on and off. */
export const FLAGS = { CREATE_PRO: false, REQUEST_A_GAME: false, GIFTS: false };
