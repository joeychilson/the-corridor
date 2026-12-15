// What every fighter sheet contains. Each clip is one generated strip: cell 1 holds the
// fighter's anchor pose, locked by a mask, so scale and ground line carry across strips.
// `view` replaces the side view for strips seen from another angle.
export type Strip = { ratio: '4:1' | '8:1'; frames: readonly string[]; action: string; view?: string }

// The original sheets' house style, so new fighters match the hand-framed cast.
const style =
  'gritty hand-inked Korean noir manhwa style: cel shading with super bold black shadows, graphic simplified shapes, crisp black outline, realistic adult proportions about 7.5 heads tall'


// Frame names after the anchor. Names are the runtime's vocabulary for poses.
const enemyClips = {
  idle: { ratio: '4:1', frames: ['breathe', 'taunt', 'hunch', 'glance', 'brace'] },
  walk: { ratio: '8:1', frames: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'dash'] },
  strike: { ratio: '4:1', frames: ['wind', 'tell', 'hit', 'recoil', 'second'] },
  drive: { ratio: '4:1', frames: ['crouch', 'tell', 'lunge', 'reach', 'recover'] },
  break: { ratio: '4:1', frames: ['raise', 'tell', 'smash', 'low', 'recover'] },
  snare: { ratio: '4:1', frames: ['lean', 'tell', 'grab', 'hold', 'throw'] },
  hurt: { ratio: '4:1', frames: ['head', 'gut', 'reel', 'daze', 'weave'] },
  fall: { ratio: '8:1', frames: ['launch', 'air', 'impact', 'down', 'kneel', 'held', 'tumble'] },
} as const

type EnemyActions = Record<keyof typeof enemyClips, string>
const shared: Omit<EnemyActions, 'strike' | 'drive' | 'break' | 'snare'> = {
  idle:
    '(2) the same guard stance mid-breath, shoulders risen, (3) taunting: chin up, beckoning with the lead hand, (4) wounded, hunched, one hand pressed to the ribs, (5) guard stance glancing over his shoulder, (6) shouldering forward, ready to advance',
  walk:
    '(2) right heel striking the ground ahead, legs wide apart, (3) weight dropping onto the right leg, left foot lifting behind, (4) left leg swinging past the right, knee bent, foot clear of the ground, (5) left heel striking ahead, legs wide apart, (6) weight on the left leg, right foot lifting behind, (7) right leg swinging past the left, foot clear of the ground; frames 2 to 7 form one smooth walking cycle advancing to the right with his guard kept up, every frame a visibly different leg position, (8) a low fast dash forward',
  hurt:
    '(2) struck in the face, head snapped back, (3) struck in the gut, doubled over, (4) reeling backward off balance, arms flailing, (5) dazed and wobbling, eyes unfocused, (6) slipping a punch, ducking and leaning back',
  fall:
    '(2) launched backward off his feet by a blow, (3) airborne, body horizontal, (4) slamming into the floor, (5) lying flat on his back, knocked out, (6) on one knee, pushing himself up, (7) seized by the collar and held up limp, feet dragging, (8) thrown, tumbling through the air head over heels',
}

// `cell` widens the square frame cell for sheets whose reach outgrows the standard one.
type Fighter = { who: string; clips: Record<string, Strip>; cell?: number }

function enemy(who: string, attacks: Pick<EnemyActions, 'strike' | 'drive' | 'break' | 'snare'>, own: Partial<EnemyActions> = {}) {
  const actions: EnemyActions = { ...shared, ...attacks, ...own }
  const clips: Record<string, Strip> = {}
  for (const [name, clip] of Object.entries(enemyClips))
    clips[name] = { ...clip, action: actions[name as keyof EnemyActions] }
  return { who, clips } satisfies Fighter
}

export const fighters: Record<string, Fighter> = {
  jopok: enemy(
    'Korean gangster foot soldier: crew cut, slightly oversized black suit, white open-collar shirt, thin gold chain',
    {
      strike:
        '(2) cocking a right straight punch, fist drawn back at the ribs, (3) the last instant before the punch, weight loaded, eyes locked on the target, (4) full extension, right fist at head height, shoulder turned in, (5) recoiling to guard, (6) a fast left follow-up hook',
      drive:
        '(2) dropping into a low crouch, (3) coiled to spring, head down, (4) lunging shoulder-first in a tackle, (5) arms reaching forward at the end of the lunge, (6) regaining balance',
      break:
        '(2) raising both fists high above his head, (3) at the top of a huge overhead hammer-fist, body arched back, (4) smashing both fists down, (5) bent low at the end of the swing, (6) straightening up',
      snare:
        '(2) leaning in, hands open, (3) arms spread wide to grab, (4) lunging to seize by the collar, (5) holding an invisible opponent by the collar with both hands, (6) hurling him aside',
    },
  ),
  yangachi: enemy(
    'skinny Korean street punk: messy bleached blond hair, white surgical face mask, plain navy tracksuit with two thin white piping lines and no logos, gray slippers over bare feet',
    {
      strike:
        '(2) bouncing on his toes, cocking a wild right hook, (3) the last instant before the hook, shoulder wound back, (4) the hook landing at head height, body twisted, (5) stumbling with the swing, (6) a sneaky left jab',
      drive:
        '(2) crouching low like a sprinter, (3) springing off his back foot, (4) a flying knee, airborne, knee driving forward at chest height, (5) landing off balance, arms out, (6) recovering his stance',
      break:
        '(2) hopping back, winding up, (3) spinning, back turned, arm cocked for a spinning backfist, (4) the spinning backfist landing, arm whipped out straight, (5) finishing the spin, off balance, (6) back to a bouncing stance',
      snare:
        '(2) sidestepping, hands low, (3) reaching out to grab, (4) snatching a headlock, arm hooked forward at neck height, (5) squeezing an invisible headlock, (6) shoving away',
    },
  ),
  riot: enemy(
    'Korean riot police officer: full black riot armor, black helmet with the clear visor raised, a large clear polycarbonate riot shield on his left forearm and a black baton in his right hand; he carries the shield and baton in every frame',
    {
      strike:
        '(2) raising the baton over the top of the shield, (3) the last instant before the jab, baton cocked, shield tight, (4) jabbing the baton forward over the shield at head height, (5) pulling the baton back, (6) a quick second baton jab',
      drive:
        '(2) lowering his body behind the shield, (3) shoulder braced into the shield, about to charge, (4) charging forward, the shield thrust out in front, (5) the end of the shield bash, shield extended, (6) settling back behind the shield',
      break:
        '(2) lifting the baton high, (3) at the top of a two-handed overhead baton smash, shield swung aside, (4) the baton smashing down, (5) bent forward after the smash, (6) hauling the shield back up',
      snare:
        '(2) planting his feet behind the shield, (3) the shield angled forward to pin, (4) driving the shield forward to pin someone against a wall, (5) pressing hard into the shield, (6) shoving off',
    },
    {
      hurt:
        '(2) struck in the visor, head snapped back, (3) struck in the gut, hunched behind the shield, (4) the shield knocked wide, reeling backward, (5) dazed, shield hanging low, (6) hunkered down behind the raised shield, blocking',
    },
  ),
  ssireum: enemy(
    'huge Korean ssireum wrestler: shaved head, thick neck and arms, black sleeveless undershirt, a white satba cloth belt tied around his waist and thigh, loose black pants, bare feet with taped ankles',
    {
      strike:
        '(2) drawing back a heavy open-palm slap, (3) the last instant before the slap, arm cocked wide, (4) the palm strike landing at head height, (5) following through, heavy, (6) a shoving forearm',
      drive:
        '(2) sinking his hips low, arms wide, (3) head down like a bull, (4) charging shoulder-first, massive and low, (5) arms wrapping forward at the end of the charge, (6) rising back up',
      break:
        '(2) clasping both hands together overhead, (3) at the top of a double axe-handle smash, back arched, (4) the clasped fists crashing down, (5) bent low after the impact, (6) straightening up, rolling his shoulders',
      snare:
        '(2) crouching with arms spread wide, (3) lunging to grab the belt, (4) both arms locked around an invisible opponent in a bear hug, (5) lifting the invisible opponent off the ground, (6) a belly-to-belly throw to the side',
    },
  ),
  hapkido: enemy(
    'lean Korean hapkido enforcer: slicked-back black hair, rimless glasses, black turtleneck, charcoal slacks, black leather shoes; calm, precise, open-handed stance',
    {
      strike:
        '(2) drawing back a knife-hand strike, (3) the last instant before the strike, hand poised edge-on, (4) the knife-hand chop landing at neck height, arm straight, (5) retracting to the open guard, (6) a fast palm heel to the face',
      drive:
        '(2) pivoting, turning his back, (3) mid-spin, back to the target, knee chambered, (4) a spinning back kick, leg fully extended at stomach height, (5) recovering from the kick, (6) settling into his open guard',
      break:
        '(2) lifting his front leg high, (3) at the top of an axe kick, leg vertical above his head, (4) the heel chopping down, (5) planting the foot, low, (6) back to guard',
      snare:
        '(2) open hands reaching, (3) catching a wrist, (4) twisting the caught wrist into a lock, (5) bending the arm behind, applying pressure, (6) flipping the opponent with the wrist lock',
    },
    {
      hurt:
        '(2) struck in the face, glasses knocked askew, head snapped back, (3) struck in the gut, doubled over, (4) reeling backward off balance, (5) dazed, straightening his glasses, (6) slipping a punch with a calm lean back',
    },
  ),
  knife: enemy(
    'gaunt Korean fish-market knife man: hollow cheeks, unkempt short hair, dark work shirt, a long dark green rubber apron, black rubber boots, cream rubber gloves, a long thin sashimi knife in his right hand; he holds the knife in every frame',
    {
      strike:
        '(2) drawing the knife back low, (3) the last instant before a slash, blade turned out, (4) a horizontal knife slash at chest height, arm fully extended, (5) the blade swept past, (6) a quick backhand return slash',
      drive:
        '(2) crouching, knife held low and forward, (3) coiled to lunge, eyes locked on the target, (4) a long lunging stab, arm and knife fully extended, (5) the end of the lunge, overextended, (6) drawing back',
      break:
        '(2) raising the knife high in an icepick grip, (3) at the top of an overhead stab, (4) stabbing straight down, (5) bent forward after the stab, (6) straightening up, blade ready',
      snare:
        '(2) reaching out with the free hand, (3) grabbing the collar, knife hidden, (4) yanking forward, knife raised to the throat, (5) holding an invisible opponent with the knife at the throat, (6) shoving away',
    },
  ),
  collector: enemy(
    'Korean loan shark boss: curly permed black hair, smug grin, a gray double-breasted suit over an open patterned silk shirt, gold wristwatch, a box cutter with the blade out in his right hand; he holds the box cutter in every frame',
    {
      strike:
        '(2) a feint: shoulders dipping as if to slash, then freezing with a smirk, (3) the real tell: box cutter cocked back at the hip, eyes narrowed, (4) a fast box cutter slash at face height, arm fully extended, (5) flicking the blade back, (6) a quick backhand slash',
      drive:
        '(2) sliding low, blade hidden behind his leg, (3) coiled, weight on the back foot, (4) a long lunging box cutter stab, (5) overextended at the end of the lunge, (6) straightening his jacket',
      break:
        '(2) stepping into a spin, (3) mid-spin, back turned, blade trailing, (4) a spinning slash, arm whipped out wide, (5) finishing the spin, low, (6) back in his loose stance, grinning',
      snare:
        '(2) reaching with the free hand, smiling, (3) grabbing a necktie or collar, (4) yanking forward, blade raised beside the face, (5) holding an invisible victim close, blade at the cheek, (6) shoving away with a laugh',
    },
  ),
  butcher: enemy(
    'enormous Korean butcher from Majang-dong market: shaved head, thick neck, furious face, a filthy cream undershirt under a heavy blood-smeared rubber apron, dark cargo pants, black rubber boots, a big meat cleaver in his right hand; he holds the cleaver in every frame',
    {
      strike:
        '(2) hauling the cleaver back over his shoulder, (3) the last instant before the hack, body coiled, (4) a heavy horizontal cleaver hack at chest height, (5) the cleaver dragged through, off balance, (6) a backhand swat with his free forearm',
      drive:
        '(2) lowering his head and shoulders like a bull, (3) pawing forward, about to charge, (4) charging shoulder-first, massive, apron flying, (5) at the end of the charge, arms spread to crush, (6) skidding to a stop',
      break:
        '(2) raising the cleaver high with both hands, (3) at the top of a two-handed overhead chop, back arched, (4) the cleaver chopping straight down into the floor, (5) wrenching the cleaver free, bent over, (6) straightening up, breathing hard',
      snare:
        '(2) reaching out with a huge open hand, (3) lunging to grab the throat, (4) seizing an invisible throat and lifting, (5) holding the invisible victim up off the floor, cleaver raised, (6) hurling him down',
    },
  ),
  baksu: enemy(
    'eerie Korean male shaman (baksu): pale gaunt face, a tall black horsehair gat hat, a long flowing white hanbok robe tied with a red sash, white beoseon socks, straw-soled shoes, a ritual knife with small brass bells on the pommel in each hand; he holds both belled knives in every frame',
    {
      strike:
        '(2) crossing both knives in front of his chest, (3) the last instant before the slash, knives drawn wide like wings, (4) a twin knife slash crossing at chest height, robe sleeves flaring, (5) knives trailing, bells swinging, (6) a reverse slash with the left knife',
      drive:
        '(2) spinning slowly in a ritual dance, robe flaring, (3) mid-spin, back turned, (4) a spinning lunge with both knives extended, (5) the end of the lunge, robe settling, (6) a still, upright ritual pose',
      break:
        '(2) leaping upward, knives raised overhead, (3) at the top of the leap, both knives pointed down, (4) plunging both knives downward as he lands, (5) crouched low after the plunge, (6) rising slowly, head tilted',
      snare:
        '(2) rattling the bells of both knives hypnotically, (3) one hand reaching out, fingers spread, (4) seizing an invisible victim by the face, (5) holding the invisible victim close, knife raised, (6) casting the victim aside',
    },
  ),
  warden: enemy(
    'stern Korean prison warden: gray temples, hard face, a navy guard uniform with a peaked cap and brass badge, a heavy ring of iron keys on his belt, black boots, clean white gloves; precise boxing stance',
    {
      strike:
        '(2) drawing back a gloved straight right, (3) the last instant before the punch, perfectly balanced, (4) a crisp straight right at head height, (5) snapping back to guard, (6) a fast left hook',
      drive:
        '(2) lowering his shoulder, (3) braced to charge, cap low over his eyes, (4) a driving shoulder charge, (5) arms reaching at the end of the charge, (6) recovering his stance',
      break:
        '(2) unhooking the heavy ring of iron keys from his belt, (3) the key ring whirling overhead, (4) the key ring smashing down like a flail, (5) bent forward after the swing, (6) hooking the keys back on his belt',
      snare:
        '(2) pulling handcuffs from his belt, (3) reaching out to cuff a wrist, (4) snapping a cuff onto an invisible wrist, (5) hauling the cuffed invisible prisoner by the chain, (6) yanking the prisoner off balance',
    },
  ),
  inmate: enemy(
    'Korean prison inmate just let out of his cell: shaved head with stubble, gaunt hard face, a faded pale blue prison uniform of loose shirt and trousers with a small white chest patch showing the number 503, worn black rubber slippers, cloth-wrapped knuckles; a wild, scrappy brawler',
    {
      strike:
        '(2) cocking a wild looping haymaker far back, (3) the last instant before the haymaker, teeth bared, (4) a wild overhand haymaker at head height, whole body behind it, (5) stumbling forward past the punch, (6) a desperate backhand swing',
      drive:
        '(2) dropping low like a sprinter, (3) launching forward, arms open, (4) a diving tackle at waist height, (5) sprawled forward at the end of the tackle, (6) scrambling back to his feet',
      break:
        '(2) raising both fists locked together overhead, (3) at the top of a two-handed hammer blow, back arched, (4) the double fist hammering straight down, (5) bent double after the blow, (6) straightening, shaking out his hands',
      snare:
        '(2) reaching with both hands, fingers clawed, (3) lunging to grab the neck, (4) seizing an invisible throat with both hands, (5) choking an invisible victim, (6) shoving the victim away',
    },
  ),
}

const hero =
  'lean Korean man in his late twenties: messy black hair, scuffed hard face, a red satin Korean souvenir jacket with white sleeve stripes and black-and-white striped ribbed collar, cuffs and hem, black track pants, black canvas sneakers with white soles, both hands wrapped in dirty white tape'
const battered = ', battered: track pants torn open at both knees, dirt and scuffs on his clothes, scrapes and a cut on his face'

// The hero bare-handed, clean and battered. Every move he makes has its own strip so his cels
// match the cast's resolution; the kicks need the wide cell.
const walking =
  '(2) right heel striking the ground ahead, legs wide apart, (3) weight dropping onto the right leg, left foot lifting behind, (4) left leg swinging past the right, knee bent, foot clear of the ground, (5) left heel striking ahead, legs wide apart, (6) weight on the left leg, right foot lifting behind, (7) right leg swinging past the left, foot clear of the ground; frames 2 to 7 form one smooth, fast, purposeful walking cycle advancing to the right with his guard kept up, every frame a visibly different leg position, '
const heroClips: Record<string, Strip> = {
  idle: {
    ratio: '4:1',
    frames: ['block', 'rest', 'wipe', 'winded', 'sway'],
    action:
      '(2) blocking: both forearms raised high in front of his face, elbows tight together, chin tucked behind them, (3) resting between fights: standing upright, guard lowered to his chest, catching his breath, ' +
      '(4) wiping blood from his mouth with the back of his taped right hand, eyes still forward, (5) exhausted, bent over with both hands braced on his knees, (6) a tired, sagging guard, fists drooping, swaying on his feet',
  },
  walk: {
    ratio: '8:1',
    frames: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'dash'],
    action: walking + '(8) a low fast dash forward, body leaning hard into it, guard up',
  },
  jab: {
    ratio: '8:1',
    frames: ['wind', 'snap', 'hit', 'back'],
    action:
      '(2) starting a left jab: weight shifting forward, lead fist leaving his chin, (3) the jab halfway out, (4) the left jab fully extended straight to the right at head height, arm locked, right fist guarding his jaw, (5) snapping the jab back to guard',
  },
  cross: {
    ratio: '8:1',
    frames: ['wind', 'snap', 'hit', 'back'],
    action:
      '(2) loading a right cross: rear hip and shoulder cocked back, right fist at his jaw, (3) hips turning, the right fist driving forward past his lead hand, ' +
      '(4) the right cross fully extended straight to the right at head height, shoulder turned in, rear heel lifted, his back partly toward the viewer, (5) recoiling into guard',
  },
  kick: {
    ratio: '8:1',
    frames: ['chamber', 'snap', 'hit', 'back', 'turn', 'spin'],
    action:
      '(2) chambering a side kick: right knee raised high to his chest, (3) the leg shooting out, (4) a high side kick fully extended straight to the right at head height, his body leaning back as a counterweight, (5) the leg retracting, foot about to land, ' +
      '(6) turning his back toward the viewer, spinning to kick, (7) a spinning back kick fully extended straight to the right at chest height, his back toward the viewer',
  },
  knee: {
    ratio: '8:1',
    frames: ['crouch', 'leap', 'hit', 'land'],
    action:
      '(2) dropping low, coiled to spring, (3) springing up and forward off his back foot, arms reaching ahead, (4) a flying knee, airborne, right knee driving forward at chest height, both hands pulling down on an invisible head, (5) landing, knees bent, absorbing the fall',
  },
  smash: {
    ratio: '8:1',
    frames: ['step', 'raise', 'hit', 'low'],
    action:
      '(2) stepping in, both fists clasped together at his chest, (3) both clasped fists raised high over his head, back arched, (4) hammering both fists straight down in front of him at chest height, whole body behind it, (5) bent low at the end of the blow',
  },
  lift: {
    ratio: '8:1',
    frames: ['dip', 'rise', 'hit', 'back'],
    action:
      '(2) dipping low, right fist dropped to his hip, (3) driving up from his legs, the right uppercut rising, (4) the uppercut at full height, fist above his head, body stretched upward onto his toes, (5) settling back into guard',
  },
  grapple: {
    ratio: '8:1',
    frames: ['reach', 'clinch', 'set', 'toss', 'shove'],
    action:
      '(2) lunging to grab, right hand clawed and reaching forward at neck height, (3) clinching: both hands gripping an invisible man by the collar at chest height, pulling him close, (4) braced to throw: feet planted wide, hands still gripping the invisible collar, hips twisting, ' +
      '(5) hurling the invisible man aside: arms flung forward at chest height, hands open, (6) slamming the invisible man into a wall: a two-handed shove driving straight forward at chest height, front leg lunging',
  },
  hurt: {
    ratio: '8:1',
    frames: ['head', 'gut', 'caught', 'kneel', 'down'],
    action:
      '(2) struck in the face, head snapped back, (3) struck in the gut, doubled over, (4) seized by the collar by an invisible grip, struggling, both hands clawing at the hands on his collar, ' +
      '(5) down on one knee, one hand on the floor, pushing himself up, (6) knocked out flat on his back on the floor',
  },
  turn: {
    ratio: '4:1',
    frames: ['back', 'away'],
    view: 'seen from behind',
    action:
      '(2) seen from directly behind: standing still at the mouth of a long corridor, fists loose at his sides, a large embroidered tiger across the back of his jacket, (3) seen from behind at a three-quarter angle, walking away from the viewer, guard rising',
  },
}
Object.assign(fighters, {
  hero: { who: hero, clips: heroClips, cell: 640 },
  'hero-worn': { who: hero + battered, clips: heroClips, cell: 640 },
})

// The hero's armed sheets, clean and battered. Cell 1 of each strip is his ready stance with the
// weapon, and the runtime swaps to these sheets only while he holds it.
type Arm = { holding: string; noun: string; carry: string; dash: string; block: string; swing: string }
function armed(name: string, arm: Arm): Record<string, Fighter> {
  const hold =
    `(2) right heel striking the ground ahead, legs wide apart, (3) weight on the right leg, left foot lifting behind, (4) left heel striking ahead, legs wide apart, (5) weight on the left leg, right foot lifting behind; ` +
    `frames 2 to 5 form one walking cycle advancing to the right with ${arm.carry}, (6) a low fast dash forward, ${arm.dash}, (7) blocking: ${arm.block}, ` +
    `(8) struck in the face, head snapped back, still gripping the ${arm.noun}`
  const clips = {
    hold: { ratio: '8:1', frames: ['walk1', 'walk2', 'walk3', 'walk4', 'dash', 'block', 'hurt'], action: hold },
    swing: { ratio: '8:1', frames: ['wind', 'hit', 'follow', 'back', 'throw'], action: arm.swing },
  } as const
  const who = (look: string) => `${look}, holding ${arm.holding}; he holds it in every frame until it is thrown`
  return {
    [name]: { who: who(hero), clips, cell: 640 },
    [`${name}-worn`]: { who: who(hero + battered), clips, cell: 640 },
  }
}
const arsenal = {
  ...armed('hammer', {
    holding: 'a claw hammer with a worn wooden handle and a steel claw head in his right hand',
    noun: 'hammer',
    carry: 'the hammer held ready at his hip',
    dash: 'the hammer held tight to his body',
    block: 'left forearm raised high in front of his face, the hammer cocked back at his hip',
    swing:
      '(2) the hammer raised high behind his head, body coiled, (3) the hammer smashing down and forward at head height, arm fully extended, (4) follow-through, the hammer low across his body, ' +
      '(5) a fast backhand swing, the hammer whipping forward at head height, (6) having just thrown the hammer forward: throwing arm extended toward the right, hand open and empty, the hammer gone',
  }),
  ...armed('pipe', {
    holding: 'a rusty steel scaffolding pipe about one meter long in both hands',
    noun: 'pipe',
    carry: 'the pipe held low and angled forward in both hands',
    dash: 'the pipe held tight across his body',
    block: 'the pipe held horizontally in both hands in front of his face',
    swing:
      '(2) the pipe drawn back over his right shoulder in both hands, (3) a full two-handed horizontal swing, the pipe extended straight out at head height, (4) follow-through, the pipe swung past his left side, ' +
      '(5) a two-handed jab driving the end of the pipe straight forward at chest height, (6) having just thrown the pipe spinning forward: both arms extended toward the right, hands empty, the pipe gone',
  }),
  ...armed('bat', {
    holding: 'a wooden baseball bat with a black taped grip in both hands',
    noun: 'bat',
    carry: 'the bat held low and angled forward in both hands',
    dash: 'the bat held tight across his body',
    block: 'the bat held horizontally in both hands in front of his face',
    swing:
      '(2) the bat cocked behind his right shoulder like a batter, (3) a full horizontal swing, the bat extended straight out at chest height, (4) follow-through, the bat wrapped around past his left shoulder, ' +
      '(5) a short chopping swing, the bat driven down and forward at head height, (6) having just thrown the bat spinning forward: both arms extended toward the right, hands empty, the bat gone',
  }),
  ...armed('sashimi', {
    holding: 'a long thin single-edged Korean sashimi knife in his right hand',
    noun: 'knife',
    carry: 'the knife held low and forward',
    dash: 'the knife held low and tight',
    block: 'left forearm raised high in front of his face, the knife held back low',
    swing:
      '(2) the knife drawn back across his chest, (3) a fast forward slash, arm fully extended at chest height, (4) follow-through, the blade trailing low behind the slash, ' +
      '(5) a straight thrust, the knife driven forward at chest height, (6) having just thrown the knife forward: arm extended toward the right, hand open and empty, the knife gone',
  }),
  ...armed('soju', {
    holding: 'a green glass soju bottle gripped by the neck in his right hand',
    noun: 'bottle',
    carry: 'the bottle held ready at his hip',
    dash: 'the bottle held tight to his body',
    block: 'left forearm raised high in front of his face, the bottle cocked back',
    swing:
      '(2) the bottle raised high over his head, (3) smashing the bottle down at head height, arm fully extended, (4) follow-through, arm low across his body, ' +
      '(5) a backhand swing of the bottle at head height, (6) having just thrown the bottle forward: arm extended toward the right, hand open and empty, the bottle gone',
  }),
}
Object.assign(fighters, arsenal)

// The hero snapping the flash camera from his pocket. The runtime shows it only for the flash,
// and paints the light itself.
const camera = (look: string): Fighter => ({
  who: `${look}, holding a battered black film camera with a big chrome flash gun on top in his right hand; the flash is not lit`,
  clips: {
    flash: {
      ratio: '4:1',
      frames: ['raise', 'fire', 'lower'],
      action:
        '(2) whipping the camera up toward the right, (3) firing it: the camera thrust out at arm\'s length at eye level, aimed straight to the right, the flash gun pointed at the enemy, his left forearm raised to shield his own eyes, ' +
        '(4) lowering the camera back toward his hip, already stepping forward into his guard',
    },
  },
  cell: 640,
})
Object.assign(fighters, { camera: camera(hero), 'camera-worn': camera(hero + battered) })

export function prompt(f: Fighter, clip: Strip) {
  const n = clip.frames.length + 1
  return (
    `Sprite-sheet strip for a 2D side-scrolling beat 'em up: ${n} equal-width cells left to right. ` +
    `Cell 1 already contains the character. Keep it unchanged; it fixes his identity, outfit, art style and exact scale. ` +
    `In each of cells 2 to ${n} draw the SAME man (${f.who}) in the same ${style}, ` +
    `same height and proportions as in cell 1, full body, ${clip.view ?? 'strict side view facing right'}, feet on the same ground line as cell 1 unless airborne, ` +
    `torso centered in its cell, exactly one figure per cell, nothing crossing cell borders. ` +
    `Frames: ${clip.action}. Plain flat backdrop. No text, no logos, no floor, no shadows, no motion lines, no effects.`
  )
}
