# Island Tycoons
Responsive low-poly 3D island prototype built with Three.js.

Run with the Flask app (python app.py) or a static web server; browser modules may not work from file://.

## Optional online presence
1. Create a dedicated Supabase project for this game.
2. Enable Anonymous Sign-Ins in Supabase Authentication settings.
3. Add the project URL and public anon/publishable key to supabase-config.js. Never put a service_role key in browser code.
4. Reload the game. Supabase Realtime presence and player movement activate.

## Controls
Desktop: WASD/arrows move, drag the world to rotate the camera, E gathers, click places blocks in build mode, Space jumps.
Phone/tablet: virtual joystick moves, swipe rotates the camera, E gathers, up button jumps.

## Important prototype limits
Inventory and crafting currently save locally in the browser. Online mode currently syncs player presence and movement only. Shared world persistence, server-validated gathering/economy, enforced 20-player admission, and auction bidding are not yet implemented. The market button is a placeholder.
