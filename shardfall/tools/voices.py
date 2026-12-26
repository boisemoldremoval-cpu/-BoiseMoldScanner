# Spoken lines: all original. voice = Kokoro speaker, rate = speed, pitch = playback ratio, fx = radio | choir | hive
S, Y, A, P, R = 'sel', 'yes', 'atk', 'pis', 'rdy'  # selected, order, attack order, clicked too often, trained
UNITS = {
 'v_wrk': (6, 1.1, 1.06, 'radio', {S: ["Rigger here.", "Need something welded?", "Tools are warm."], Y: ["On it.", "I'll get it done.", "Moving out."], A: ["With a wrench? Fine.", "This voids the warranty."], P: ["I charge by the click, you know.", "I had a desk job once. Nobody shot at the desk."], R: ["Rigger, clocking in."]}),
 'v_inf': (5, 1.12, 1.0, 'radio', {S: ["Trooper, listening.", "Eyes open.", "Say the word."], Y: ["Copy that.", "Boots moving.", "Understood."], A: ["Weapons free!", "Light them up!", "Putting rounds on it."], P: ["You keep tapping, I keep counting.", "They told me there would be dental.", "Is this thing on? Yes. It's on."], R: ["Trooper, suited and loaded."]}),
 'v_fir': (10, 1.05, .94, 'radio', {S: ["Somebody cold?", "Pilot light's on.", "Tanks are full."], Y: ["Warming up.", "Walking the fire.", "Gladly."], A: ["Burn it down!", "Everything's kindling!"], P: ["I used to be a pastry chef.", "Careful. I'm flammable too."], R: ["Scorcher, ready to cook."]}),
 'v_sge': (6, 1.0, .9, 'radio', {S: ["Longbow crew.", "Gun's hot.", "Give me a grid."], Y: ["Treads rolling.", "Repositioning.", "Driver, move."], A: ["Target locked.", "Shell in the pipe.", "Fire mission!"], P: ["What? Speak up, it's loud in here.", "Click on the target, not on me."], R: ["Longbow, crewed and ready."]}),
 'v_air': (4, 1.12, 1.0, 'radio', {S: ["Kestrel on station.", "Clear skies.", "Go for Kestrel."], Y: ["Banking.", "New heading.", "Riding the wind."], A: ["Diving in.", "Tally, one target.", "Missiles away."], P: ["This is your captain. Please stop poking the aircraft.", "In flight meal is, regrettably, also missiles."], R: ["Kestrel, wheels up."]}),
 'v_big': (5, .92, .8, 'radio', {S: ["Warden active.", "All systems armoured.", "I am the wall."], Y: ["Advancing.", "Make room.", "Ground is shaking."], A: ["Crushing resistance.", "Rockets armed.", "They will notice."], P: ["I weigh ninety tons. Reconsider.", "There is no ladder. I live in here now."], R: ["Warden, walking."]}),
 'a_wrk': (8, 1.0, 1.16, 'choir', {S: ["I am listening.", "What shall be raised?", "Light in hand."], Y: ["It is woven.", "I drift onward.", "As designed."], A: ["I was not made for this.", "If I must, I must."], P: ["I have measured your patience. It is small.", "Tickling a lantern achieves nothing."], R: ["The mote awakens."]}),
 'a_inf': (9, 1.02, .9, 'choir', {S: ["My blade is lit.", "I stand ready.", "Speak, conductor."], Y: ["With honour.", "The path is clear.", "So it shall be."], A: ["Edge to edge!", "None shall outshine us!", "For the first dawn!"], P: ["I have duelled suns. You are merely persistent.", "Patience is also a weapon. Mine is dulling."], R: ["The lancer stands ready."]}),
 'a_rng': (8, 1.02, .95, 'choir', {S: ["I am focused.", "All facets aligned.", "Show me the angle."], Y: ["Refracting.", "I shift position.", "The light bends."], A: ["Through the heart of them.", "Let them see clearly.", "Shattering."], P: ["Fingerprints. On crystal. Really.", "I can see your side of the glass."], R: ["The prism is cut."]}),
 'a_cst': (1, .92, .88, 'choir', {S: ["I have seen this.", "The storm is listening.", "Ask, and I will answer."], Y: ["As it was foretold.", "I glide there.", "Inevitable."], A: ["The sky will answer.", "Their ending is written.", "Hush, now."], P: ["I foresaw that click. And the next one.", "The future is mostly you, poking me."], R: ["The oracle opens her eyes."]}),
 'a_air': (7, 1.05, .95, 'choir', {S: ["Wings of morning.", "I hold the high air.", "Above all."], Y: ["Ascending.", "On bright wings.", "I turn."], A: ["Judgement falls.", "From the sun, unseen!", "They look up too late."], P: ["Halos are not handles.", "I am admired from a distance. Try it."], R: ["The seraph takes flight."]}),
 'a_big': (9, .9, .72, 'choir', {S: ["I remember mountains.", "The monolith wakes.", "I am patient."], Y: ["One step. Then another.", "I walk.", "The earth allows it."], A: ["Be unmade.", "The long light comes.", "Kneel."], P: ["You are a very small noise.", "I was old when your star was dust. Stop that."], R: ["The monolith walks again."]}),
}
# adviser: one line per event, three races
ADV = {
 'shards': ["We're short on shards.", "More shards. Feed the Heart.", "Our shards are too few."],
 'gas': ["Not enough gas for that.", "The gas runs thin.", "We require more gas."],
 'supply': ["Supply is maxed. Build another stack.", "Too many mouths. Grow more blooms.", "Our light is stretched. Raise an obelisk."],
 'base': ["Our base is taking fire!", "They cut at the Heart!", "The beacon is under assault!"],
 'army': ["Our forces are under attack!", "The swarm bleeds!", "Our kin are embattled!"],
 'workers': ["They're hitting our riggers!", "They hunt the tenders!", "They strike at our motes!"],
 'done': ["Construction complete.", "It has grown.", "The structure is whole."],
 'upg': ["Upgrade finished.", "We have changed.", "Our knowledge deepens."],
 'place': ["Can't build there.", "It will not root there.", "It cannot stand there."],
 'power': ["Enemy strike incoming!", "Something falls upon us!", "A great power stirs against us!"],
 'ready': ["Orbital lance is standing by.", "The eruption is ripe.", "Stillness awaits your word."],
 'energy': ["Not enough energy.", "It is spent. Wait.", "The light must gather first."],
 'hidden': ["Cloaked contact. We need a sweep.", "Something unseen bites. Taste the air.", "An unseen hand strikes. Reveal it."],
 'fall': ["Shardfall inbound. Get there first.", "The sky drops food. Take it.", "Shards descend. Claim them."],
 'win': ["That's all of them. Good work, commander.", "All is one. All is Mycel.", "The dark is lifted. Well fought."],
 'lose': ["We've lost the base. It's over.", "The Heart is silent.", "Our light goes out."],
 'start': ["Commander on deck. Let's dig in.", "Wake. Spread. Consume.", "The beacon is lit. We await you."],
}
ADV_VOICE = [(3, 1.08, 1.0, 'radio'), (10, .98, .84, 'hive'), (9, .96, .86, 'choir')]
