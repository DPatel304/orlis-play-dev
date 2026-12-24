/* Orlis's word bank: every word a made game's title can have, besides its things' own names (decision 0240). Families pick a title, they never
   type one, so what is not here can not be said. A new word must be kind beside any thing at all: a bunny, a teddy and a banana. So no word for a
   body, a colour, a people or a place on the map, nothing that could be an insult ("Lumpy", "Loopy"), nothing about hurting or eating outside TASTY,
   and none of more than twelve letters (it must fit a title card). */
const words = (s) => s.trim().split(/\s+/);

/* describing words by mood: the three titles of a game each come from another mood */
export const MOODS = {
  silly: words(`Wobbly Giggly Dizzy Wacky Zany Silly Goofy Jiggly Wiggly Squiggly Squirmy Wriggly Tickly Giddy Topsy-Turvy Upside-Down Inside-Out
    Back-To-Front Higgledy Wonky Wibbly Boingy Bouncy Springy Squishy Squeaky Squelchy Bubbly Burbly Gurgly Honking Quacking Hiccuping Sneezing
    Snorting Chuckling Cackling Babbling Bumbling Fumbling Tumbling Rumbling Jumbled Muddled Tangled Scrambled Puzzled Surprised Unlikely Curious
    Peculiar Ridiculous Hilarious Cartoony Clownish Jokey Playful Pranking Prancing Flapping Waddling Wobbling Jiggling Dancing Moonwalking`),
  speedy: words(`Zippy Speedy Zooming Whizzing Racing Rushing Dashing Darting Flying Soaring Swooping Diving Gliding Sliding Slippery Skidding Swerving
    Spinning Twirling Whirling Swirling Twisting Rolling Rocketing Turbo-Charged Supersonic Lightning Whooshing Zigzag Nippy Swift Rapid Quick
    Hurrying Scurrying Scampering Galloping Trotting Sprinting Jogging Skipping Hopping Leaping Bounding Vaulting Bolting Breakneck Nonstop
    Unstoppable Restless Runaway Escaping Roaming Wandering Travelling Express Hasty Fleeting Streaking Motoring`),
  sporty: words(`Sporty Champion Winning Mighty Heroic Brave Bold Daring Fearless Plucky Gutsy Tough Sturdy Strong Super-Strong Powerful Energetic
    Lively Peppy Snappy Sprightly Springing Stretching Jumping Juggling Balancing Somersault Cartwheeling Acrobatic Athletic Olympic-Size Record-Breaking
    All-Star Top-Notch First-Class Gold-Medal League-Leading Undefeated Unbeatable Determined Confident Focused Steady Nimble Agile Limber Flexible
    Trusty Loyal Team-Up High-Five Victory Trophy Playoff Halftime Training Warm-Up Marathon Relay`),
  spooky: words(`Spooky Haunted Ghostly Eerie Shadowy Moonlit Midnight Whispering Mysterious Secret Hidden Vanishing Invisible Creaking Creaky Cobwebby
    Foggy Misty Murky Gloomy Howling Shivering Shivery Quivering Trembling Spine-Tingling Hair-Raising Enchanted Bewitched 
    Forgotten Ancient Mummified Monstrous Growling Rattling Clanking Flickering Glowing Glow-Eyed Prowling Lurking Creeping
    Sneaky Sneaking Tiptoeing Stealthy Sly Twilight Pumpkin Phantom Werewolf Vampire Zombie Skeleton`),
  space: words(`Cosmic Galactic Stellar Lunar Solar Orbiting Interstellar Rocket Martian Saturn Jupiter Neptune Pluto Venus Mercury Comet
    Meteor Asteroid Nebula Supernova Satellite Astronaut Alien Robot Robotic Laser Magnetic Electric Digital Futuristic Hyper Warp-Speed
    Zero-Gravity Weightless Floating Hovering Drifting Drifty Launching Landing Lost-In-Space Moonwalk Starship Stardust Spaceship Telescope Turbo
    Plasma Neon Holographic Beeping Blinking Whirring Teleporting Time-Travel Far-Out Faraway`),
  magic: words(`Magic Magical Sparkly Sparkling Glittery Glittering Shimmering Shimmery Twinkling Twinkly Gleaming Glinting Dazzling Radiant Enchanting
    Charming Spellbound Wishful Wishing Dreamy Dreaming Wondrous Wonderful Marvellous Amazing Astonishing Fantastic Fabulous Legendary Mythical
    Storybook Once-Upon Royal Regal Princely Majestic Noble Knightly Dragon Unicorn Wizard Mermaid Pixie Genie Treasure Jewelled Diamond Crystal
    Rainbow Kaleidoscope Prismatic Lucky Charmed Special Splendid Grand Glorious Miraculous Unbelievable Impossible`),
  jolly: words(`Jolly Happy Cheerful Cheery Merry Joyful Joyous Gleeful Smiling Smiley Grinning Beaming Laughing Singing Humming Whistling Clapping Cheering
    Celebrating Festive Birthday Holiday Weekend Musical Jazzy Funky Groovy Snazzy Swaying Boogie Disco Rock-And-Roll Marching Drumming
    Jingling Jangling Tinkling Chiming Friendly Kind Kindly Generous Thankful Hopeful Sunny-Side Bright Brilliant Colourful Confetti Popular Famous
    Fancy Dapper Dandy Splashing Party-Time Excited Thrilled Overjoyed`),
  cosy: words(`Cosy Cuddly Snuggly Snuggling Fluffy Fuzzy Feathery Velvety Woolly Silky Soft Gentle Quiet Calm Peaceful Sleepy Snoozy Snoozing Snoring Yawning
    Napping Drowsy Dozing Bedtime Lullaby Pyjama Pillow Blanket Slipper Mitten Button Patchwork Knitted Stitched Handmade Homemade Teeny Tiny
    Teeny-Tiny Little Mini Pocket Pint-Sized Dainty Dinky Itty-Bitty Precious Beloved Favourite Huggable Hugging Welcoming Neighbourly Fireside
    Teatime Storytime Rainy-Day Slow-Motion Daydreaming Relaxing Resting`),
  wild: words(`Untamed Jungle Safari Tropical Mountain Canyon Volcano River Waterfall Forest Woodland Treetop Island Desert Oasis Prairie Garden Orchard
    Dinosaur Jurassic Prehistoric Gigantic Enormous Colossal Humongous Whopping Towering Titanic Massive Immense Thundering Stormy Windy Gusty
    Blustery Roaring Stampeding Stomping Trampolining Climbing Swimming Paddling Surfing Sailing Exploring Adventurous Discovering Undiscovered
    Unexplored Pirate Cowboy Viking Ninja Explorer Jungle-Gym Backyard Campfire Camping Hiking Outdoor`)
};
/* ... and only for things to eat */
export const TASTY = words(`Tasty Yummy Delicious Scrumptious Crunchy Crispy Munchy Zesty Tangy Fizzy Sugary Sweet Sherbet Frosted Sprinkled Toasted Baked
  Fresh Ripe Picnic Breakfast Lunchbox Supper Snack-Time Bakery Kitchen Market Farmhouse Buttery Minty`);

/* the place's own words */
export const PLACES = {
  meadow: words('Sunny Grassy Breezy Daisy Buttercup Clover Springtime Morning Daytime Countryside Hillside Farmyard Summery Blooming Blossoming Dewy Leafy Flowery Picnic-Day Blue-Sky'),
  sunset: words('Evening Sunset Dusky Golden-Hour Glowy Twilit Lantern Firefly Lamplit Sundown After-Dinner Late-Night Hazy Mellow Rosy End-Of-Day Skyline Balmy Lingering Afterglow'),
  autumn: words('Autumn Harvest Windswept Rustling Acorn Conker Hayride Scarecrow Orchard-Day October November Leaf-Pile Bonfire Nutshell Haystack Cornfield Chilly Crinkly'),
  night: words('Starry Starlit Moonbeam Night-Time Nighttime Midnight-Sky Moonlight Night-Owl Stargazing Milky-Way Moonrise Sleepover Bedtime-Sky Dreamland Overnight Nocturnal Candlelit Torchlight'),
  snow: words('Snowy Frosty Icy Wintry Winter Snowball Snowman Igloo Polar Arctic Penguin Icicle Blizzard Sledging Skiing Skating Frozen Freezing Snowed-In Snow-Day'),
  beach: words('Beachy Sandy Seaside Splashy Salty Sandcastle Seashell Seagull Lighthouse Ocean Wavy Tidal Lagoon Coral Surfside Summer Vacation Sunhat Boardwalk Harbour')
};

/* what the game is, by its job */
export const DOING = {
  collect: words('Catch Grab Chase Collection Roundup Gather Harvest-Time Quest Search Scoop Swoop Scramble Pickup Rescue Haul Catch-A-Thon Grab-A-Thon Treasury Snag Fetch Find Rainfall'),
  dodge: words('Dodge Dodge-Off Dash Escape Getaway Sidestep Shuffle Slalom Swerve Weave Sneak-Past Close-Call Near-Miss Maze Obstacle Limbo Dodgeathon Zigzagger Wiggle-Past Breakout Runaround Slip-By Lookout Scoot'),
  keepup: words('Bounce Keep-Up Juggle Bounce-Off Volley Rally Float Boost Lift-Off Bounceathon Trampoline Balance Hover Lob High-Jump Up-And-Up Loft Launch Boing Rebound Skyward Uplift Airtime'),
  stack: words('Stack Tower Stack-Off Stackathon Build Pile Castle Pyramid Topper Steeple Builder Blueprint Wobble-Tower Sky-Tower Stack-Up Balancing-Act Construction Heap Monument Spire Mountain-Top High-Rise Foundation')
};

/* the last word: what kind of do it is */
export const EVENTS = words(`Party Bonanza Bash Show Parade Carnival Festival Fiesta Jamboree Gala Fair Funfair Circus Picnic Celebration Ceremony Shindig
  Hullabaloo Hoopla Hubbub Rumpus Ruckus Frenzy Craze Mania Fever Whirlwind Extravaganza Spectacular Showdown Challenge Contest Cup
  Championship Tournament Finals Games League Olympics Race Relay-Race Derby Marathon-Day Workout Bootcamp Academy School Club Squad Crew Band
  Orchestra Concert Jam Disco-Night Hoedown Boogie-Time Shuffle-Time Adventure Expedition Voyage Journey Mission Safari-Trip Odyssey Escapade Caper
  Mystery Puzzle Riddle Surprise Wonderland Kingdom Village Island-Hop Planet Galaxy Universe World Factory Workshop Laboratory Museum Playground
  Playhouse Treehouse Clubhouse Holiday-Camp Weekend-Away Day Time Hour Season Story Tale Saga Legend Chronicles Diaries Special-Edition Remix Mix-Up
  Medley Muddle Jumble Tangle Tumble Whirl Swirl Twirl Spin Rush Flurry Storm Splash Avalanche Whoosh`);

/* how a title may begin */
export const OPENERS = ['The Great', 'The Big', 'The Grand', 'The Amazing', 'The Secret', 'The Mighty', 'The Ultimate', 'The Famous', 'The Annual', 'Super', 'Mega', 'Ultra',
  'Turbo', 'Epic', 'Hooray For', 'Welcome To', 'Mission', 'Operation', 'Planet', 'Team', 'Club', 'Camp', 'Captain', 'Professor', 'Doctor', 'Super-Duper', 'Extra', 'Totally',
  'Absolutely', 'Seriously', 'Really', 'Double', 'Triple', 'Maximum'];
