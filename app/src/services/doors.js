/* The doors between the parts: what one part opens of another. The director (main.js) fills them in when the app starts; a part goes through a door and never knows
   whose room is behind it, so each part can change on its own (0301). With no director (a test of one part), a door opens nothing. */
const none = () => null;
export const doors = {
  into: none,              /* ({ g, from, cubo }) the way into a game comes up over the screen (ui/loading/launch.js) */
  arrive: none,            /* (screen, ready) straight after power-on: the menu arrives under the intro's opening doors (ui/intro/arrival.js) */
  framingCheck: none,      /* ({ onDone, players }) is everyone in the picture? (ui/loading/framing-check.js) */
  profileSheet: none,      /* ({ onRecalibrate, onWho, onClosed, onChanged }) behind the profile face (ui/profiles/settings.js) */
  settings: none,          /* (onRecalibrate) the Settings page */
  closet: none,            /* ({ profile, home, cuboEl, boxRect, onClosed }) Cubo's closet (ui/closet/closet.js) */
  claudeChecklist: none    /* ({ onConnected }) the steps to connect Claude (ui/create/connect-claude.js) */
};
