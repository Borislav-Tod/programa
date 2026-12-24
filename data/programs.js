// Тренировъчните програми по постове.
//
// Всеки пост има:
//   title – заглавие на програмата
//   info  – общи бележки (екран „Как да тренирам“): списък от { title, text }
//   days  – тренировъчните дни. Играчът сам избира кой ден да направи.
//
// Всеки ден: title, focus, warmup (текст) и parts – части (ISOMETRICS, POWER, ...).
// Всяко упражнение в част:
//   name – име
//   sets – серии × повторения, напр. "4 x 4-5" (първото число е броят серии в приложението)
//   rpe  – целево натоварване (1-10)
//   rest – почивка между сериите
//   note – описание / как се изпълнява
//   group – мускулна група за кръговите диаграми на началния екран: legs, back, chest, arms или core
// Килограмите не се пишат тук – играчът ги въвежда в приложението за всяка серия.
//
// Програмите с sample: true са ПРИМЕРНИ и показват надпис за това.

window.POSITIONS = {
  middle: 'Централен блокировач',
  libero: 'Либеро',
  outside: 'Посрещач',
  opposite: 'Диагонал',
  setter: 'Разпределител',
};

// Мускулните групи, в този ред, на началния екран.
window.GROUPS = {
  legs: 'Крака',
  back: 'Гръб',
  chest: 'Гърди',
  arms: 'Ръце и рамене',
  core: 'Корем',
};

window.PROGRAMS = {};

// Централен блокировач – от Middle_Blocker_Gym_Program_v2.xlsx
window.PROGRAMS.middle ={
    "title":  "MIDDLE BLOCKER GYM PROGRAM - 4 DAYS / WEEK (185-187 cm)",
    "info":  [
                 {
                     "title":  "Weekly layout",
                     "text":  "Day 1 Lower Strength + Vertical Power | Day 2 Upper Strength + Overhead Durability | Day 3 Lower Power + Blocking Footwork | Day 4 Upper Volume + Rotational Power. Example week: Mon / Tue / Thu / Sat. Keep 48 h between Day 1 and Day 3, and avoid Day 1 or Day 3 the day before a match."
                 },
                 {
                     "title":  "Session order",
                     "text":  "Warm-up \u003e Isometrics \u003e Power (fresh) \u003e Strength \u003e Accessory \u003e Core. Isometrics at the start of every day."
                 },
                 {
                     "title":  "Why it fits a middle at 185-187",
                     "text":  "You give up some natural reach, so the edge comes from a fast, high jump, quick slide-steps to the block, strong landings and a durable hitting shoulder. Hence: more jump and power work than for a libero, heavier squat/hinge, real overhead pressing, rotational throws, and knee/Achilles prep (isometrics, calf work, controlled landings)."
                 },
                 {
                     "title":  "Effort (RPE)",
                     "text":  "RPE = how hard a set feels out of 10 (10 = nothing left, 8 = about 2 reps left). The RPE column in each Day sheet is the target for working sets. Week 1: low end of the range | Week 2: middle | Week 3: top of the range | Week 4: DELOAD (same exercises, ~60% of the weight, 2 sets fewer, RPE about 6). Then add 2.5-5 kg to the lifts and repeat."
                 },
                 {
                     "title":  "Jumps",
                     "text":  "Jumps are about quality, not tiredness: stop a set when height or speed drops. Middles already jump a lot in practice, so in heavy practice/match weeks drop the Depth Jumps and cut Box Jumps to 2 sets. Sharp or ongoing pain under the kneecap = stop jumping and see a physio."
                 },
                 {
                     "title":  "Progression",
                     "text":  "When you hit the top of the rep range on all sets at the target RPE, add weight next session."
                 },
                 {
                     "title":  "Килограми",
                     "text":  "В приложението: за всяка серия впиши килограмите, с които я направи, и я отметни. Ако оставиш полето празно, отметката взима килограмите от миналия път. Weights are not prescribed: pick a load that matches the RPE."
                 },
                 {
                     "title":  "Notes",
                     "text":  "General plan, not medical advice. Stop any exercise that causes sharp pain and see a coach/physio."
                 },
                 {
                     "title":  "What changed in v2",
                     "text":  "Isometrics: Single Weighted Wall Sit (Day 1) and Barbell Split Squat ISO (Day 1 and Day 4) replace the old versions; other isometrics unchanged. Added: Nordic Curl / Seated Leg Curl (Day 1, hamstrings), External Rotation (Day 2, rotator cuff), Slide-Step to Block Jump (Day 3, block footwork), Copenhagen Plank instead of Side Plank (Day 3, adductors). Back Extension on Day 3 is now 2 x 10."
                 }
             ],
    "days":  [
                 {
                     "title":  "Ден 1",
                     "focus":  "LOWER STRENGTH + VERTICAL POWER",
                     "warmup":  "WARM-UP (10 min): foam roll hips/quads/calves, ankle + hip mobility, glute band walks, pogo hops, 2 light squat ramp sets",
                     "parts":  [
                                   {
                                       "title":  "ISOMETRICS",
                                       "items":  [
                                                     {
                                                         "name":  "Single Weighted Wall Sit ISO Hold (5-10 kg plate on the thigh, other leg off the floor)",
                                                         "group":  "legs",
                                                         "sets":  "2 x 30 sec/leg",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Back flat on the wall, knee over ankle. Start light, stop if the knee hurts"
                                                     },
                                                     {
                                                         "name":  "Barbell Split Squat ISO Hold",
                                                         "group":  "legs",
                                                         "sets":  "2 x 35 sec/leg",
                                                         "rpe":  "6",
                                                         "rest":  "45 s",
                                                         "note":  "Bar on the upper back in a rack with safety pins set. Bottom position, front knee over mid-foot, push the floor away. Start light"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "POWER (fresh, before the heavy lift)",
                                       "items":  [
                                                     {
                                                         "name":  "Box Jumps (step down, don\u0027t jump down)",
                                                         "group":  "legs",
                                                         "sets":  "4 x 3",
                                                         "rpe":  "6-7",
                                                         "rest":  "90 s",
                                                         "note":  "Max intent on every rep, stop the set when height or speed drops"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "STRENGTH",
                                       "items":  [
                                                     {
                                                         "name":  "Back Squat",
                                                         "group":  "legs",
                                                         "sets":  "4 x 4-5",
                                                         "rpe":  "7-8",
                                                         "rest":  "2-3 min",
                                                         "note":  "Controlled 2-3 s down, drive up as fast as possible"
                                                     },
                                                     {
                                                         "name":  "Nordic Curl (odd weeks) / Seated Leg Curl, 3-4 s lowering (even weeks)",
                                                         "group":  "legs",
                                                         "sets":  "Nordic: 2 x 3-6 | Leg Curl: 3 x 8-10",
                                                         "rpe":  "7-8",
                                                         "rest":  "90 s",
                                                         "note":  "Nordic: bodyweight only, lower over 4-5 s, catch yourself with your hands and push back up. Wk 1 = 2 x 3, add 1 rep per week. Leg Curl: seated if available, full stretch, 3-4 s down. Hamstrings get very sore 2-3 days later, so keep it away from match days"
                                                     },
                                                     {
                                                         "name":  "Barbell Romanian Deadlift",
                                                         "group":  "legs",
                                                         "sets":  "3 x 6-8",
                                                         "rpe":  "7-8",
                                                         "rest":  "2 min",
                                                         "note":  "Hips back, bar close, feel hamstrings stretch, glutes finish the rep"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "ACCESSORY",
                                       "items":  [
                                                     {
                                                         "name":  "Standing Single-Leg Calf Raise (3 s down, 1 s pause at bottom)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 12-15/leg",
                                                         "rpe":  "8-9",
                                                         "rest":  "60 s",
                                                         "note":  "Straight-knee version loads the Achilles for landing and jumping"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "CORE",
                                       "items":  [
                                                     {
                                                         "name":  "Palloff Press",
                                                         "group":  "core",
                                                         "sets":  "3 x 8/side",
                                                         "rpe":  "7",
                                                         "rest":  "60 s",
                                                         "note":  "Resist rotation, ribs down, slow press out"
                                                     },
                                                     {
                                                         "name":  "Hanging Leg Raise",
                                                         "group":  "core",
                                                         "sets":  "3 x 10-12",
                                                         "rpe":  "7",
                                                         "rest":  "60 s",
                                                         "note":  "No swinging; curl the pelvis up"
                                                     }
                                                 ]
                                   }
                               ]
                 },
                 {
                     "title":  "Ден 2",
                     "focus":  "UPPER STRENGTH + OVERHEAD DURABILITY",
                     "warmup":  "WARM-UP (8-10 min): band pull-aparts, scap push-ups, thoracic rotations, band external rotations, 1-2 light ramp sets",
                     "parts":  [
                                   {
                                       "title":  "ISOMETRICS",
                                       "items":  [
                                                     {
                                                         "name":  "Push-Up ISO Hold (mid-range, chest ~5 cm off floor)",
                                                         "group":  "chest",
                                                         "sets":  "2 x 30 sec",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Full-body tension, glutes squeezed"
                                                     },
                                                     {
                                                         "name":  "Y-T-W Hold with Dumbbells (light)",
                                                         "group":  "back",
                                                         "sets":  "2 x 30 sec",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Chest on incline bench, squeeze shoulder blades"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "POWER",
                                       "items":  [
                                                     {
                                                         "name":  "Medicine Ball Overhead Slam",
                                                         "group":  "arms",
                                                         "sets":  "3 x 6",
                                                         "rpe":  "6",
                                                         "rest":  "60 s",
                                                         "note":  "Max intent, full extension, copies the arm-swing/block press pattern"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "STRENGTH",
                                       "items":  [
                                                     {
                                                         "name":  "Weighted Pull-Ups (or lat pulldown machine)",
                                                         "group":  "back",
                                                         "sets":  "4 x 5-6",
                                                         "rpe":  "7-8",
                                                         "rest":  "2 min",
                                                         "note":  "Full hang to chin over bar. Machine if you can\u0027t hit reps cleanly"
                                                     },
                                                     {
                                                         "name":  "Dumbbell Bench Press",
                                                         "group":  "chest",
                                                         "sets":  "4 x 6-8",
                                                         "rpe":  "7-8",
                                                         "rest":  "2 min",
                                                         "note":  "Elbows ~45 degrees, shoulder blades pinned back"
                                                     },
                                                     {
                                                         "name":  "Dumbbell Shoulder Press (seated)",
                                                         "group":  "arms",
                                                         "sets":  "4 x 6-8",
                                                         "rpe":  "7-8",
                                                         "rest":  "90 s",
                                                         "note":  "Middles hit and block overhead all week: build it, but keep the shoulder blade moving freely"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "ACCESSORY",
                                       "items":  [
                                                     {
                                                         "name":  "Face Pull or Rear-Delt Cable Fly",
                                                         "group":  "back",
                                                         "sets":  "3 x 12-15",
                                                         "rpe":  "7",
                                                         "rest":  "60 s",
                                                         "note":  "Shoulder balance for all the hitting and blocking"
                                                     },
                                                     {
                                                         "name":  "Band or Cable External Rotation (elbow at the side)",
                                                         "group":  "arms",
                                                         "sets":  "2 x 12-15/side",
                                                         "rpe":  "7",
                                                         "rest":  "45 s",
                                                         "note":  "Slow return, no shrugging. Rotator cuff for all the hitting and blocking"
                                                     },
                                                     {
                                                         "name":  "Overhead Tricep Extension",
                                                         "group":  "arms",
                                                         "sets":  "3 x 10-12",
                                                         "rpe":  "8-9",
                                                         "rest":  "60 s",
                                                         "note":  "Full stretch at the bottom"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "CORE",
                                       "items":  [
                                                     {
                                                         "name":  "Dead Bug (slow, exhale at the bottom)",
                                                         "group":  "core",
                                                         "sets":  "3 x 8/side",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Low back stays flat on the floor"
                                                     }
                                                 ]
                                   }
                               ]
                 },
                 {
                     "title":  "Ден 3",
                     "focus":  "LOWER POWER + BLOCKING FOOTWORK",
                     "warmup":  "WARM-UP (10 min): foam roll, hip + ankle mobility, glute bridges, pogo hops, 2 sub-max jumps",
                     "parts":  [
                                   {
                                       "title":  "ISOMETRICS",
                                       "items":  [
                                                     {
                                                         "name":  "Bulgarian Split Squat ISO Hold",
                                                         "group":  "legs",
                                                         "sets":  "2 x 30 sec/leg",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Mid-range hold, torso slightly forward"
                                                     },
                                                     {
                                                         "name":  "Isometric Calf Hold (barbell or smith, heels high)",
                                                         "group":  "legs",
                                                         "sets":  "2 x 35 sec",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Stay tall on the balls of the feet, no bouncing"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "POWER (fresh, before the heavy lifts)",
                                       "items":  [
                                                     {
                                                         "name":  "Depth Jump (20-30 cm box, minimal ground time)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 4",
                                                         "rpe":  "6-7",
                                                         "rest":  "2 min",
                                                         "note":  "Advanced: skip in heavy match/practice weeks or with any knee pain. Land, jump at once"
                                                     },
                                                     {
                                                         "name":  "Lateral Bounds (stick each landing 1 s)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 6/side",
                                                         "rpe":  "6-7",
                                                         "rest":  "75 s",
                                                         "note":  "Copies the slide-step to the block, land soft, knee over toes"
                                                     },
                                                     {
                                                         "name":  "Slide-Step to Block Jump (2 lateral steps, then jump with arms up)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 3/side",
                                                         "rpe":  "6-7",
                                                         "rest":  "90 s",
                                                         "note":  "Copies the block approach. Quick plant, land balanced on both feet. Skip in heavy match/practice weeks"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "STRENGTH",
                                       "items":  [
                                                     {
                                                         "name":  "Trap Bar Deadlift",
                                                         "group":  "legs",
                                                         "sets":  "4 x 4-5",
                                                         "rpe":  "7-8",
                                                         "rest":  "2-3 min",
                                                         "note":  "Fast pull, controlled lower"
                                                     },
                                                     {
                                                         "name":  "Bulgarian Split Squat",
                                                         "group":  "legs",
                                                         "sets":  "3 x 8/leg",
                                                         "rpe":  "7-8",
                                                         "rest":  "90 s",
                                                         "note":  "Slow lowering, leave 1-2 reps in reserve"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "ACCESSORY",
                                       "items":  [
                                                     {
                                                         "name":  "Cossack Squat (bodyweight or goblet)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 6/side",
                                                         "rpe":  "7",
                                                         "rest":  "75 s",
                                                         "note":  "Hip mobility and strength for wide, low blocking footwork"
                                                     },
                                                     {
                                                         "name":  "Seated Calf Raise",
                                                         "group":  "legs",
                                                         "sets":  "3 x 12-15",
                                                         "rpe":  "8-9",
                                                         "rest":  "60 s",
                                                         "note":  "Bent-knee version trains the soleus for landing resilience"
                                                     },
                                                     {
                                                         "name":  "Back Extension (45 degree)",
                                                         "group":  "back",
                                                         "sets":  "2 x 10",
                                                         "rpe":  "7",
                                                         "rest":  "60 s",
                                                         "note":  "Pause 1 s at the top, glutes on"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "CORE",
                                       "items":  [
                                                     {
                                                         "name":  "Copenhagen Plank",
                                                         "group":  "core",
                                                         "sets":  "3 x 20-30 sec/side",
                                                         "rpe":  "7",
                                                         "rest":  "45 s",
                                                         "note":  "Use the short lever (knee on the bench) if the groin pulls. Adductors for slide-steps and landings"
                                                     },
                                                     {
                                                         "name":  "Ab Wheel Rollout (or stability-ball rollout)",
                                                         "group":  "core",
                                                         "sets":  "3 x 8-10",
                                                         "rpe":  "7-8",
                                                         "rest":  "60 s",
                                                         "note":  "Ribs down, stop before the low back sags"
                                                     }
                                                 ]
                                   }
                               ]
                 },
                 {
                     "title":  "Ден 4",
                     "focus":  "UPPER VOLUME + ROTATIONAL POWER (light legs)",
                     "warmup":  "WARM-UP (8 min): band pull-aparts, scap push-ups, thoracic rotations, hip mobility, 1-2 light ramp sets",
                     "parts":  [
                                   {
                                       "title":  "ISOMETRICS",
                                       "items":  [
                                                     {
                                                         "name":  "Back Extension ISO Hold (parallel to floor)",
                                                         "group":  "back",
                                                         "sets":  "2 x 35 sec",
                                                         "rpe":  "6-7",
                                                         "rest":  "45 s",
                                                         "note":  "Glutes + hamstrings, don\u0027t hyperextend"
                                                     },
                                                     {
                                                         "name":  "Barbell Split Squat ISO Hold",
                                                         "group":  "legs",
                                                         "sets":  "2 x 35 sec/leg",
                                                         "rpe":  "6",
                                                         "rest":  "45 s",
                                                         "note":  "Lighter than Day 1, just keep tension. Rack with safety pins set"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "POWER",
                                       "items":  [
                                                     {
                                                         "name":  "Rotational Medicine Ball Throw (against wall)",
                                                         "group":  "core",
                                                         "sets":  "3 x 5/side",
                                                         "rpe":  "6-7",
                                                         "rest":  "60 s",
                                                         "note":  "Hips lead, then torso, then arms. This is the hitting chain"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "STRENGTH / VOLUME",
                                       "items":  [
                                                     {
                                                         "name":  "Leg Press (controlled, feet shoulder-width)",
                                                         "group":  "legs",
                                                         "sets":  "3 x 8-10",
                                                         "rpe":  "7",
                                                         "rest":  "90 s",
                                                         "note":  "Low-fatigue quad volume, don\u0027t lock the knees"
                                                     },
                                                     {
                                                         "name":  "Incline Dumbbell Press",
                                                         "group":  "chest",
                                                         "sets":  "4 x 8-10",
                                                         "rpe":  "7-8",
                                                         "rest":  "90 s",
                                                         "note":  "30 degree bench"
                                                     },
                                                     {
                                                         "name":  "Dumbbell Row (chest-supported or single arm)",
                                                         "group":  "back",
                                                         "sets":  "4 x 8-10",
                                                         "rpe":  "7-8",
                                                         "rest":  "90 s",
                                                         "note":  "Pull elbow to hip, pause at the top"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "ACCESSORY",
                                       "items":  [
                                                     {
                                                         "name":  "Cable Lateral Raise",
                                                         "group":  "arms",
                                                         "sets":  "3 x 12-15",
                                                         "rpe":  "8-9",
                                                         "rest":  "60 s",
                                                         "note":  "Light, controlled, stop at shoulder height"
                                                     },
                                                     {
                                                         "name":  "Face-Away Bayesian Cable Curl (or Preacher Curl)",
                                                         "group":  "arms",
                                                         "sets":  "3 x 10-12",
                                                         "rpe":  "8-9",
                                                         "rest":  "60 s",
                                                         "note":  "Slow lowering, full stretch"
                                                     }
                                                 ]
                                   },
                                   {
                                       "title":  "CORE",
                                       "items":  [
                                                     {
                                                         "name":  "Weighted Band Palloff Press",
                                                         "group":  "core",
                                                         "sets":  "3 x 5-8/side",
                                                         "rpe":  "7-8",
                                                         "rest":  "60 s",
                                                         "note":  "Heavier band, explosive press out, slow return"
                                                     },
                                                     {
                                                         "name":  "Hanging Leg Raise",
                                                         "group":  "core",
                                                         "sets":  "2 x 10-12",
                                                         "rpe":  "7",
                                                         "rest":  "60 s",
                                                         "note":  "Shorter than Day 1"
                                                     }
                                                 ]
                                   }
                               ]
                 }
             ]
};

// Либеро – преписана от снимките на програмата (1.jpg–4.jpg).
// Колоната с описанията (Cue / Notes) не се вижда на снимките, затова note е празно.
window.PROGRAMS.libero = {
  title: 'Либеро – 4 дни седмично',
  info: [],
  days: [
    {
      title: 'Ден 1',
      focus: 'LOWER STRENGTH + CORE',
      warmup: '',
      parts: [
        {
          title: 'ISOMETRICS',
          items: [
            { name: 'Dumbbell Split Squat ISO Hold', sets: '2 x 35 sec/leg', rpe: '6', rest: '45 s', note: '' },
            { name: 'Isometric Calf Hold (barbell or smith, heels high)', sets: '2 x 35 sec', rpe: '6-7', rest: '45 s', note: '' },
          ],
        },
        {
          title: 'STRENGTH',
          items: [
            { name: 'Back Squat', sets: '4 x 5-6', rpe: '7-8', rest: '2-3 min', note: '' },
            { name: 'Nordic Curl (odd weeks) / Seated Leg Curl, 3-4 s lowering (even weeks)', sets: 'Nordic: 2 x 3-6 | Leg Curl: 3 x 8-10', rpe: '7-8', rest: '90 s', note: '' },
            { name: 'Single Leg RDL', sets: '3 x 8/leg', rpe: '7-8', rest: '90 s', note: '' },
            { name: 'Barbell Hip Thrust', sets: '3 x 8-10', rpe: '7-8', rest: '90 s', note: '' },
          ],
        },
        {
          title: 'ACCESSORY',
          items: [
            { name: 'Standing Single-Leg Calf Raise (3 s down, 1 s pause at bottom)', sets: '3 x 12-15/leg', rpe: '8-9', rest: '60 s', note: '' },
          ],
        },
        {
          title: 'CORE',
          items: [
            { name: 'Palloff Press', sets: '3 x 8/side', rpe: '7', rest: '60 s', note: '' },
            { name: 'Hanging Leg Raise', sets: '3 x 10-12', rpe: '7', rest: '60 s', note: '' },
          ],
        },
      ],
    },
    {
      title: 'Ден 2',
      focus: 'UPPER STRENGTH + SHOULDER HEALTH',
      warmup: 'WARM-UP (8 min): band pull-aparts, scap push-ups, arm circles, band external rotations, 1-2 light ramp sets',
      parts: [
        {
          title: 'ISOMETRICS',
          items: [
            { name: 'Push-Up ISO Hold (mid-range, chest ~5 cm off floor)', sets: '2 x 30 sec', rpe: '6-7', rest: '45 s', note: '' },
            { name: 'Y-T-W Hold with Dumbbells (light)', sets: '2 x 30 sec', rpe: '6-7', rest: '45 s', note: '' },
          ],
        },
        {
          title: 'POWER',
          items: [
            { name: 'Medicine Ball Slam', sets: '3 x 8', rpe: '6', rest: '60 s', note: '' },
          ],
        },
        {
          title: 'STRENGTH',
          items: [
            { name: 'Weighted Pull-Ups (or lat pulldown machine)', sets: '4 x 5-6', rpe: '7-8', rest: '2 min', note: '' },
            { name: 'Dumbbell Bench Press', sets: '4 x 6-8', rpe: '7-8', rest: '2 min', note: '' },
          ],
        },
        {
          title: 'ACCESSORY',
          items: [
            { name: 'Dumbbell Shoulder Press (neutral grip, seated)', sets: '3 x 8', rpe: '7', rest: '90 s', note: '' },
            { name: 'Face Pull or Rear-Delt Cable Fly + Overhead Tricep Extension (3x10-12)', sets: '3 x 12-15', rpe: '7', rest: '60 s', note: '' },
          ],
        },
        {
          title: 'CORE',
          items: [
            { name: 'Dead Bug (slow, with exhale at the bottom)', sets: '3 x 8/side', rpe: '6-7', rest: '45 s', note: '' },
          ],
        },
      ],
    },
    {
      title: 'Ден 3',
      focus: 'LOWER POWER + POSTERIOR CHAIN',
      warmup: 'WARM-UP (10 min): foam roll, hip + ankle mobility, glute bridges, pogo hops, 2 sub-max box jumps',
      parts: [
        {
          title: 'ISOMETRICS',
          items: [
            { name: 'Isometric Single Weighted Wall Sit (thighs parallel)', sets: '2 x 30 sec/leg', rpe: '6-7', rest: '45 s', note: '' },
            { name: 'Bulgarian Split Squat ISO Hold', sets: '2 x 30 sec/leg', rpe: '6-7', rest: '45 s', note: '' },
          ],
        },
        {
          title: 'POWER (do these FRESH, before the heavy lifts)',
          items: [
            { name: 'Box Jumps (step down, don\'t jump down)', sets: '4 x 4', rpe: '6-7', rest: '90 s', note: '' },
            { name: 'Lateral Bounds (stick each landing 1 s)', sets: '3 x 6/side', rpe: '6-7', rest: '75 s', note: '' },
            { name: 'Lateral Plate Jumps: 2 plates on each side, floor in the middle. Center - right - center - left - center = 1 rep', sets: '3 x 3-4 reps', rpe: '6-7', rest: '90-120 s', note: '' },
          ],
        },
        {
          title: 'STRENGTH',
          items: [
            { name: 'Bulgarian Split Squat', sets: '3 x 8/leg', rpe: '7-8', rest: '90 s', note: '' },
            { name: 'Trap Bar Deadlift', sets: '4 x 4-5', rpe: '7-8', rest: '2-3 min', note: '' },
          ],
        },
        {
          title: 'ACCESSORY',
          items: [
            { name: 'Back Extension (45 degree)', sets: '2 x 10', rpe: '7', rest: '60 s', note: '' },
          ],
        },
        {
          title: 'CORE',
          items: [
            { name: 'Copenhagen Plank', sets: '3 x 20-30 sec/side', rpe: '7', rest: '45 s', note: '' },
            { name: 'Ab Wheel Rollout (or stability ball rollout)', sets: '3 x 6-8', rpe: '7-8', rest: '60 s', note: '' },
          ],
        },
      ],
    },
    {
      title: 'Ден 4',
      focus: 'UPPER HYPERTROPHY + TRUNK (light legs)',
      warmup: 'WARM-UP (8 min): band pull-aparts, scap push-ups, hip mobility, 1-2 light ramp sets',
      parts: [
        {
          title: 'ISOMETRICS',
          items: [
            { name: 'Back Extension ISO Hold (parallel to floor)', sets: '2 x 35 sec', rpe: '6-7', rest: '45 s', note: '' },
            { name: 'Barbell Split Squat ISO Hold', sets: '2 x 35 sec/leg', rpe: '6', rest: '45 s', note: '' },
          ],
        },
        {
          title: 'STRENGTH / VOLUME',
          items: [
            { name: 'Скокове от клек с лост', sets: '3 x 8-10', rpe: '7', rest: '90 s', note: '' },
            { name: 'Incline Dumbbell Press', sets: '4 x 8-10', rpe: '7-8', rest: '90 s', note: '' },
            { name: 'Dumbbell Row (chest-supported or single arm)', sets: '4 x 8-10', rpe: '7-8', rest: '90 s', note: '' },
          ],
        },
        {
          title: 'ACCESSORY',
          items: [
            { name: 'Cable Lateral Raise', sets: '3 x 12-15', rpe: '8-9', rest: '60 s', note: '' },
            { name: 'Overhead Tricep Extension', sets: '3 x 10-12', rpe: '8-9', rest: '60 s', note: '' },
            { name: 'Face-Away Bayesian Cable Curl (or Preacher Curl)', sets: '3 x 10-12', rpe: '8-9', rest: '60 s', note: '' },
          ],
        },
        {
          title: 'CORE',
          items: [
            { name: 'Weighted Band Palloff Press', sets: '3 x 5-8/side', rpe: '7-8', rest: '60 s', note: '' },
            { name: 'Russian twists, on every 5 do 5 crunches with head downwards', sets: '2 x 20', rpe: '7', rest: '60 s', note: '' },
          ],
        },
      ],
    },
  ],
};
