/**
 * SEO Pages Configuration
 *
 * Centralized configuration for all programmatic SEO pages.
 * Migrated to use the new scalable SEO system from @/lib/seo.
 *
 * This file defines page data that feeds into:
 * - Dynamic route generation
 * - Prerendering
 * - Sitemap generation
 * - Schema markup
 *
 * To add new pages at scale, use the content generators from @/lib/seo
 * or add entries directly to these arrays.
 */

import type { SeoPageConfig } from '../../lib/seo';
import { generatePageId, BASE_URL } from '../../lib/seo';
import { racePrepTitle } from '../../lib/seo/titles';

// Re-export the old types for backward compatibility
export type { SeoPageConfig } from './types';

// =============================================================================
// Helper Functions
// =============================================================================

function withBaseUrl(path: string): string {
  return `${BASE_URL}${path}`;
}

// =============================================================================
// Calculator SEO Pages
// =============================================================================

export const calculatorSeoPages: SeoPageConfig[] = [
  {
    id: generatePageId('pace', 'recovery-run-pace'),
    slug: 'recovery-run-pace',
    tool: 'pace',
    path: '/calculator/recovery-run-pace',
    title: 'Recovery Run Pace Guide - Run Easy | TrainPace',
    description:
      'Find a sensible recovery-run pace from your current race fitness. Learn the talk test, when to slow down, and how recovery runs differ from easy runs.',
    h1: 'Recovery Run Pace Guide',
    intro:
      'A recovery run is a short, low-stress run between demanding sessions, not another fitness test. Use your current race result to estimate an easy training range, then let comfortable breathing and tired legs decide whether to go slower or rest.',
    bullets: [
      'Start at the slower end of your easy range; recovery pace is not a separate zone calculated by this tool.',
      'You should be able to speak in full sentences without straining. Slow down or walk if you cannot.',
      'Heat, hills, poor sleep, and accumulated fatigue can make your usual easy pace too demanding.',
      'Rest instead if running worsens pain or changes your stride. A recovery run is optional, not a mileage obligation.',
    ],
    cta: { href: '/calculator', label: 'Find Your Easy Training Range' },
    faq: [
      {
        question: 'How slow should a recovery run be?',
        answer:
          'Slow enough to feel relaxed throughout, often at the slower end of your easy range or below it. There is no universal number of seconds to add to race pace; current fatigue and conditions matter more than hitting a target.',
      },
      {
        question: 'What is the difference between an easy run and a recovery run?',
        answer:
          'Both use comfortable aerobic effort. An easy run builds general endurance; a recovery run prioritizes keeping stress low after a harder day, so it is usually shorter and may be slower.',
      },
      {
        question: 'Should I run or rest after intervals?',
        answer:
          'Either can fit a training plan. Choose rest if you are unusually tired, ill, or sore enough to alter your stride. If you run, keep it short and conversational rather than trying to make up distance.',
      },
    ],
    howTo: {
      name: 'How to choose a recovery-run pace',
      description: 'Use the calculator as a starting point, then adjust by effort.',
      steps: [
        { name: 'Use current fitness', text: 'Enter a recent race distance and finish time, not a future goal time.' },
        { name: 'Check the easy range', text: 'Start near its slower end and keep your breathing comfortable.' },
        { name: 'Adjust or rest', text: 'Slow down for fatigue, hills, or heat, and stop if pain changes your stride.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '200m-interval-pace'),
    slug: '200m-interval-pace',
    tool: 'pace',
    path: '/calculator/200m-interval-pace',
    title: '200m Interval Pace and Track Splits | TrainPace',
    description:
      'Convert kilometre or mile pace to a 200m track split. See worked examples and learn how to keep short repetitions smooth and consistent.',
    h1: '200m Interval Pace and Track Splits',
    intro:
      'A 200m repetition is half a lap in lane one of a standard 400m track. Short reps can be used for relaxed turnover or faster repetition work. Use the pace and recovery called for by your workout, and check the split after each rep instead of chasing instant GPS pace.',
    bullets: [
      'Multiply seconds per kilometre by 0.2. At 4:00/km, a 200m repetition takes 48 seconds; at 5:00/km, it takes 60 seconds.',
      'For mile pace, multiply seconds per mile by 200 / 1609.344. At 8:00/mile, 200m takes about 60 seconds.',
      'Use the marked 200m start and finish for your lane on a track, or use a measured stretch with clear endpoints.',
      'Warm up first and aim for a relaxed stride and consistent times across repetitions.',
    ],
    cta: { href: '/calculator', label: 'Find Training Paces for 200m Repeats' },
    faq: [
      {
        question: 'What is a 200m split at 4:30 per kilometre?',
        answer: '4:30 per kilometre is 270 seconds per kilometre. Multiply by 0.2 to get 54 seconds for 200m.',
      },
      {
        question: 'Why does my watch pace jump during a 200m repeat?',
        answer: 'Instant GPS pace can lag as you speed up and fluctuate on bends. For a measured 200m rep, use elapsed time between the marks to check your split.',
      },
      {
        question: 'How should I recover between 200m repetitions?',
        answer: 'Use the recovery set by your session. When the goal is relaxed speed and good form, take enough recovery to start the next rep smoothly. For a session with short jog recoveries, start at a pace you can repeat under those conditions.',
      },
    ],
    howTo: {
      name: 'How to time a 200m repetition',
      description: 'Convert a prescribed pace to a time you can check at the finish mark.',
      steps: [
        { name: 'Choose the pace', text: 'Use your workout instructions and a recent race result to choose a training pace.' },
        { name: 'Convert the pace', text: 'Multiply seconds per kilometre by 0.2 and round to the nearest second.' },
        { name: 'Time the rep', text: 'Use the lap button at the measured start and finish, then compare elapsed time with the target.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '400m-interval-pace'),
    slug: '400m-interval-pace',
    tool: 'pace',
    path: '/calculator/400m-interval-pace',
    title: '400m Interval Pace - Track Split Guide | TrainPace',
    description:
      'Convert running pace into 400m track splits with worked examples. Choose controlled interval effort from current fitness, not an all-out sprint.',
    h1: '400m Interval Pace and Track Splits',
    intro:
      'A 400m repetition is one lap in lane one of a standard outdoor track. Its target time depends on the workout: 400m at 5K effort is different from a fast repetition with full recovery. Use training zones as context, not as a reason to sprint every lap.',
    bullets: [
      'To convert min/km to a 400m split, first convert the pace to seconds and multiply by 0.4.',
      'At 4:00/km, 400m takes 96 seconds (1:36); at 5:00/km, it takes 120 seconds (2:00).',
      'For mile pace, multiply seconds per mile by 400 / 1609.344. At 8:00/mile, a 400m lap is about 1:59.',
      'Keep repetitions repeatable and follow the recovery specified by your workout. Short rests and full recoveries create different sessions.',
    ],
    cta: { href: '/calculator', label: 'Calculate Your Interval Training Pace' },
    faq: [
      {
        question: 'How do I calculate my 400m split from pace per km?',
        answer:
          'Convert minutes and seconds to total seconds, then multiply by 0.4. For 4:30/km: 270 seconds × 0.4 = 108 seconds, or 1:48 per 400m.',
      },
      {
        question: 'Is a 400m lap the same as a quarter mile?',
        answer:
          'No. A quarter mile is 402.336m, slightly longer than 400m. Use the actual repetition distance for your splits, especially when comparing track times with mile-pace targets.',
      },
      {
        question: 'Should I run every 400m repetition at maximum speed?',
        answer:
          'No. For aerobic intervals, the aim is controlled, repeatable work. Sprint sessions are a different workout. Warm up first and choose effort, repetitions, and recovery appropriate to your experience and plan.',
      },
    ],
    howTo: {
      name: 'How to work out 400m interval splits',
      description: 'Choose the effort before converting it to a lap time.',
      steps: [
        { name: 'Estimate training zones', text: 'Enter a recent race result to see training paces based on current fitness.' },
        { name: 'Match the workout', text: 'Use the pace prescribed by your session rather than automatically choosing the fastest zone.' },
        { name: 'Convert the split', text: 'Multiply seconds per kilometre by 0.4, then convert the result back to minutes and seconds.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '800m-interval-pace'),
    slug: '800m-interval-pace',
    tool: 'pace',
    path: '/calculator/800m-interval-pace',
    title: '800m Interval Pace - Two-Lap Split Guide | TrainPace',
    description:
      'Work out 800m interval times from pace per km or mile. See two-lap examples, pacing advice, and why Yasso 800s do not guarantee a marathon time.',
    h1: '800m Interval Pace and Two-Lap Splits',
    intro:
      'An 800m repetition covers two laps in lane one of a standard outdoor track. These longer repetitions make a rushed first lap costly: choose a workout-appropriate pace you can hold evenly, rather than treating the first 400m as a sprint.',
    bullets: [
      'Convert seconds per kilometre to an 800m time by multiplying by 0.8.',
      'At 4:30/km, run 800m in 3:36 with 1:48 laps. At 5:00/km, the split is 4:00 with 2:00 laps.',
      'For mile pace, multiply seconds per mile by 800 / 1609.344. At 8:00/mile, 800m takes about 3:59.',
      'The appropriate pace depends on the session and recovery. An 800m race effort is not a sustainable target for repeated aerobic intervals.',
    ],
    cta: { href: '/calculator', label: 'Find Training Paces for Your 800m Repeats' },
    faq: [
      {
        question: 'How do I convert min/km to an 800m interval time?',
        answer:
          'Convert the pace to seconds and multiply by 0.8. For 4:15/km, 255 × 0.8 = 204 seconds, or 3:24 per 800m. Even laps would be 1:42 each.',
      },
      {
        question: 'Do Yasso 800s predict my marathon time?',
        answer:
          'They are a workout, not a reliable standalone prediction. Running 800m repeats in 3:30 does not guarantee a 3:30 marathon. Long-run endurance, weekly training, fueling, weather, and the course all affect marathon performance.',
      },
      {
        question: 'How much recovery should I take between 800m repeats?',
        answer:
          'Follow the purpose of the session and your plan. Short jog recoveries make the work more continuous; longer recoveries allow faster repetitions. If you cannot hold controlled, consistent splits, reduce the pace or number of repeats rather than forcing the workout.',
      },
    ],
    howTo: {
      name: 'How to pace 800m repetitions',
      description: 'Turn a training pace into a controlled two-lap effort.',
      steps: [
        { name: 'Choose the effort', text: 'Use a recent race result and your workout instructions to select an appropriate training pace.' },
        { name: 'Calculate the target', text: 'Multiply seconds per kilometre by 0.8 for the full repetition and by 0.4 for each lap.' },
        { name: 'Run evenly', text: 'Check the first lap, avoid banking time, and keep the prescribed recovery between repetitions.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '1k-interval-pace'),
    slug: '1k-interval-pace',
    tool: 'pace',
    path: '/calculator/1k-interval-pace',
    title: '1K Interval Pace and 1000m Track Splits | TrainPace',
    description:
      'Find 1000m interval splits from kilometre or mile pace. Work out 400m and 800m checkpoints and learn how to pace a set of 1K repeats.',
    h1: '1K Interval Pace and 1000m Track Splits',
    intro:
      'A 1K repetition is 1000m, or two and a half laps in lane one of a standard 400m track. Use a 400m checkpoint to catch an overly fast start, then aim for repeatable effort across the set.',
    bullets: [
      'Your min/km pace is your 1K split. At 4:00/km, aim to pass 400m in 1:36 and 800m in 3:12, then finish in 4:00.',
      'Divide seconds per mile by 1.609344 to get seconds per kilometre. At 8:00/mile, a 1K rep takes about 4:58.',
      'Use a measured 1K route or mark 1000m on the track. With a common finish line, start 200m before it and run two more laps after passing it the first time.',
      'A threshold set with short recoveries and an interval set with longer recoveries can both use 1K repetitions at different paces.',
    ],
    cta: { href: '/calculator', label: 'Find Training Paces for 1K Repeats' },
    faq: [
      {
        question: 'What are the track checkpoints for a 4:30 1K?',
        answer: 'For a 4:30 repetition, the even checkpoints are 1:48 at 400m and 3:36 at 800m. The final 200m takes 54 seconds.',
      },
      {
        question: 'Should I run 1K intervals at 5K pace?',
        answer: 'Current 5K pace can be a starting point for some 5K-specific sessions. Threshold sessions usually call for a slower pace. Use the prescribed effort and recovery, and back off if the early reps leave you unable to hold pace through the set.',
      },
      {
        question: 'How do I pace 1K repeats on a hilly route?',
        answer: 'Run by the intended effort when the hill makes even splits impractical. Use the same stretch for each repetition if you want to compare times, or move to a flatter route for a session with strict pace targets.',
      },
    ],
    howTo: {
      name: 'How to pace 1K repetitions',
      description: 'Set a kilometre target and use checkpoints to keep the work even.',
      steps: [
        { name: 'Match the session', text: 'Use recent race fitness and the purpose of the workout to choose a target pace.' },
        { name: 'Set checkpoints', text: 'Multiply your target seconds per kilometre by 0.4 and 0.8 for the 400m and 800m marks.' },
        { name: 'Adjust across the set', text: 'Check the first rep and adjust the target if you cannot repeat it with the planned recovery.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'negative-split-marathon'),
    slug: 'negative-split-marathon',
    tool: 'pace',
    path: '/calculator/negative-split-marathon',
    title: 'Negative Split Marathon Pacing Guide | TrainPace',
    description:
      'Plan a negative-split marathon with a worked 4-hour example. Learn first-half targets, second-half pacing, and when hills or heat make even effort better.',
    h1: 'Negative Split Marathon Pacing Guide',
    intro:
      'A negative split means running the second half faster than the first. For a marathon, aim for a small, realistic difference rather than a slow first half followed by a desperate catch-up. The calculator below estimates training paces; use the worked example here to plan race splits.',
    bullets: [
      'For a 4:00 marathon with a two-minute difference between halves, run the first half in 2:01 and the second in 1:59.',
      'Those half-marathon splits average about 5:44/km then 5:38/km (9:14/mile then 9:05/mile), rounded to the nearest second.',
      'Calculate the first half as (goal time + split difference) / 2 and the second as (goal time - split difference) / 2.',
      'On a hilly course or in rising heat, even effort can be more sensible than forcing a faster second half. Keep fueling consistent from early in the race.',
    ],
    cta: { href: '/calculator', label: 'Check Your Marathon Training Paces' },
    initialInputs: { distance: '42.195' },
    faq: [
      {
        question: 'What is a negative split in a marathon?',
        answer:
          'It means your second 21.0975km is faster than your first. For example, 2:01 followed by 1:59 gives a 4:00 finish and a two-minute negative split.',
      },
      {
        question: 'Does a two-minute negative split mean starting two minutes slower than halfway?',
        answer:
          'No. The difference is between the two halves. For a 4:00 goal, shift one minute from the second half to the first: 2:01 plus 1:59, not 2:02 plus 1:58.',
      },
      {
        question: 'Is a negative split always the best marathon strategy?',
        answer:
          'No. Even pacing can also work well, and course elevation, wind, heat, fitness, and fueling change the best approach. Avoid chasing a planned split when the effort is clearly too high.',
      },
    ],
    howTo: {
      name: 'How to plan a small negative split',
      description: 'Set realistic half-marathon checkpoints without banking time early.',
      steps: [
        { name: 'Choose a realistic finish time', text: 'Base it on recent races and marathon-specific training, not only an aspirational goal.' },
        { name: 'Divide the halves', text: 'Add the desired difference to the goal time and divide by two for the first half; subtract it and divide by two for the second.' },
        { name: 'Adjust for the course', text: 'Check the elevation profile and conditions, then prioritize sustainable effort and early fueling.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '5k-pace-calculator'),
    slug: '5k-pace-calculator',
    tool: 'pace',
    path: '/calculator/5k-pace-calculator',
    title: '5K Pace Calculator - Training Paces + Pace Chart | TrainPace',
    description:
      'Free 5K pace calculator. Enter your 5K time to get VDOT-based Easy, Tempo, Threshold, and Interval training paces plus a printable pace chart.',
    h1: '5K Pace Calculator',
    intro:
      'Use a recent 5K result to generate science-backed training paces for easy runs, tempo efforts, thresholds, and intervals.',
    bullets: [
      'VDOT-style training zones from your 5K time',
      'Easy, Tempo, Threshold, Interval, Long Run paces',
      'Works in min/km or min/mile',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '5' },
    faq: [
      {
        question: 'What is a good 5K pace?',
        answer:
          'A "good" 5K pace depends on experience and age. The useful thing is consistency: use your current 5K time to set training paces you can repeat week after week.',
      },
      {
        question: 'Should easy pace feel slow for 5K training?',
        answer:
          'Yes. Easy pace should feel conversational. It builds aerobic fitness and lets you recover so you can hit your harder workouts.',
      },
      {
        question: 'How often should I update my 5K training paces?',
        answer:
          'Any time you run a meaningful PR or your fitness changes (often every 4-8 weeks in a training block).',
      },
    ],
    howTo: {
      name: 'How to calculate your 5K training paces',
      description:
        'Enter your 5K distance and finish time to get personalized training zones for easy runs, tempo runs, thresholds, and intervals.',
      steps: [
        { name: 'Enter 5K distance', text: 'Set the distance to 5.0 km (or 3.1 miles).' },
        { name: 'Enter your finish time', text: 'Type your most recent 5K time (HH:MM:SS).' },
        { name: 'Calculate training zones', text: 'Generate Easy, Tempo, Threshold, and Interval paces.' },
      ],
    },
  },
  {
    id: generatePageId('pace', '10k-pace-calculator'),
    slug: '10k-pace-calculator',
    tool: 'pace',
    path: '/calculator/10k-pace-calculator',
    title: '10K Pace Calculator - Training Zones (VDOT) | TrainPace',
    description:
      'Free 10K pace calculator. Convert your 10K race time into easy, tempo, threshold, and interval training paces using VDOT-style zones.',
    h1: '10K Pace Calculator',
    intro:
      'Your 10K is a great predictor for threshold fitness. Use it to set sustainable tempo and threshold paces.',
    bullets: [
      'Personalized training zones from a 10K result',
      'Tempo and threshold paces you can repeat',
      'Includes interval + long-run guidance',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '10' },
    faq: [
      {
        question: 'Is 10K pace the same as threshold pace?',
        answer:
          'Not exactly. 10K pace is typically faster than threshold pace. Threshold pace is the effort you can hold for about an hour.',
      },
      {
        question: 'Can I use a 10K time to train for a marathon?',
        answer:
          'Yes. A strong 10K provides a fitness anchor for training zones, then you build marathon-specific endurance with long runs and steady efforts.',
      },
    ],
    howTo: {
      name: 'How to calculate your 10K training paces',
      description:
        'Use your 10K finish time to calculate realistic easy, tempo, threshold, and interval paces.',
      steps: [
        { name: 'Select 10K distance', text: 'Set distance to 10.0 km (or 6.2 miles).' },
        { name: 'Enter your time', text: 'Input your most recent 10K race result.' },
        { name: 'Use the zones', text: 'Apply the suggested paces to workouts and long runs.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'half-marathon-pace-calculator'),
    slug: 'half-marathon-pace-calculator',
    tool: 'pace',
    path: '/calculator/half-marathon-pace-calculator',
    title: 'Half Marathon Pace Calculator - Race Pace + Training Zones',
    description:
      'Free half marathon pace calculator. Use your 13.1 finish time to estimate race pace and get VDOT-based training paces for easy, tempo, and threshold runs.',
    h1: 'Half Marathon Pace Calculator',
    intro:
      'A half marathon is one of the best "fitness benchmarks" for endurance athletes. Use it to dial in tempo work and long-run pacing.',
    bullets: [
      'Half marathon pace (min/km or min/mile)',
      'Training zones for easy, tempo, threshold, intervals',
      'Great for marathon build-ups',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '21.0975' },
    faq: [
      {
        question: 'What pace should I run a half marathon?',
        answer:
          'Start from your current fitness (a recent race) and aim for a pace you can hold steadily. The calculator helps translate results into realistic pacing.',
      },
      {
        question: 'How different are tempo pace and half marathon pace?',
        answer:
          'They can be close for many runners. Tempo pace is often a touch faster than half marathon pace, but the exact gap depends on your endurance.',
      },
    ],
    howTo: {
      name: 'How to calculate half marathon training paces',
      description:
        'Use your half marathon finish time to get training paces for easy runs, tempo workouts, threshold intervals, and long runs.',
      steps: [
        { name: 'Set distance', text: 'Choose 21.1 km (13.1 miles).' },
        { name: 'Enter your finish time', text: 'Use an official result or a hard effort time trial.' },
        { name: 'Train with the paces', text: 'Use easy pace for volume and tempo/threshold for quality.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'marathon-pace-calculator'),
    slug: 'marathon-pace-calculator',
    tool: 'pace',
    path: '/calculator/marathon-pace-calculator',
    title: 'Marathon Training Pace Calculator - Easy, Long Run & Tempo',
    description:
      'Free marathon training pace calculator. Enter a marathon time to get race pace plus easy, long run, tempo, and interval paces in min/km or min/mile. No signup.',
    h1: 'Marathon Training Pace Calculator',
    intro:
      'Use your marathon time (or a recent shorter race) to set training paces and build a simple pacing strategy for race day.',
    bullets: [
      'Marathon pace in min/km and min/mile',
      'Training zones that match your fitness',
      'Pairs well with course elevation + fueling planning',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '42.195' },
    faq: [
      {
        question: 'What pace should I run during marathon training?',
        answer:
          'Run most of your weekly distance at easy pace, add one tempo or interval session a week, and save marathon pace for specific blocks inside some long runs. The calculator gives you a pace range for each type of run.',
      },
      {
        question: 'How fast should marathon long runs be?',
        answer:
          'Most long runs should be about 20-40% slower per km or mile than marathon pace, which is the Long Run range this calculator shows. Closer to race day, some long runs can include sections at marathon pace.',
      },
      {
        question: 'Should I enter my goal time or a recent race time?',
        answer:
          'Use a recent result to set training paces, because workouts should match your current fitness. Use a goal time to see the race pace you are working toward.',
      },
      {
        question: 'How do I pace a marathon evenly?',
        answer:
          'Start slightly conservative, settle into goal effort, and avoid surges early. If the course is hilly, adjust effort (not pace) on climbs.',
      },
      {
        question: 'Can a 10K or half marathon predict marathon pace?',
        answer:
          'Yes. Shorter races are useful predictors, especially when combined with consistent long-run training.',
      },
    ],
    howTo: {
      name: 'How to calculate your marathon pace and training zones',
      description:
        'Enter your marathon time to calculate goal pace and supporting training paces for workouts.',
      steps: [
        { name: 'Choose marathon distance', text: 'Set distance to 42.195 km (26.2 miles).' },
        { name: 'Enter your time', text: 'Use a recent marathon or a realistic goal time.' },
        { name: 'Use zones in training', text: 'Build volume with easy runs and add tempo/threshold workouts.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'easy-pace-calculator'),
    slug: 'easy-pace-calculator',
    tool: 'pace',
    path: '/calculator/easy-pace-calculator',
    title: 'Easy Run Pace Calculator - Find Your Conversational Pace',
    description:
      'Easy run pace calculator. Use your race time to find a conversational easy pace range for aerobic base building and recovery runs.',
    h1: 'Easy Run Pace Calculator',
    intro:
      'Easy pace should feel surprisingly relaxed. This page helps you find a sustainable aerobic pace range based on your current fitness.',
    bullets: [
      'Conversational easy pace range',
      'Great for base building and recovery',
      'Avoids turning easy days into "medium-hard" days',
    ],
    cta: { href: '/calculator', label: 'Calculate Easy Pace' },
    howTo: {
      name: 'How to find your easy run pace',
      description:
        'Use your race result to set an easy pace that supports recovery and aerobic development.',
      steps: [
        { name: 'Enter a recent race', text: 'Use a 5K-10K-half-marathon result from the last 1-2 months.' },
        { name: 'Calculate training paces', text: 'Generate your pace zones in the calculator.' },
        { name: 'Use easy pace for volume', text: 'Run most mileage at easy pace to stay consistent.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'tempo-pace-calculator'),
    slug: 'tempo-pace-calculator',
    tool: 'pace',
    path: '/calculator/tempo-pace-calculator',
    title: 'Tempo Run Pace Calculator - Lactate Threshold Workouts',
    description:
      'Tempo pace calculator. Convert your race time to a tempo pace for steady-state threshold workouts and controlled hard runs.',
    h1: 'Tempo Run Pace Calculator',
    intro:
      'Tempo runs are the bread-and-butter of distance training. Use your race time to set a tempo pace you can sustain without fading.',
    bullets: [
      'Tempo pace targets from race fitness',
      'Useful for 20-40 minute steady efforts',
      'Helps avoid starting too fast',
    ],
    cta: { href: '/calculator', label: 'Calculate Tempo Pace' },
    initialInputs: { distance: '21.0975' },
    faq: [
      {
        question: 'What is tempo pace?',
        answer:
          'Tempo pace is a comfortably hard effort you can hold steadily, close to the pace you could race for about an hour. You should be able to say a short phrase, but not hold a conversation.',
      },
      {
        question: 'Is tempo pace the same as threshold pace?',
        answer:
          'Often, yes. In Jack Daniels\' system a tempo run is about 20 minutes at threshold pace. Other coaches use "tempo" more loosely, for anything between marathon pace and threshold pace, so check what your plan means.',
      },
      {
        question: 'How long should a tempo run be?',
        answer:
          'About 20 minutes at threshold pace is the classic session, plus a warm-up and cool-down. For steady runs of 40 minutes or more, slow down toward marathon pace.',
      },
      {
        question: 'How often should I do a tempo run?',
        answer:
          'Once a week is enough for most runners. Keep easy days on either side so you can hold the pace without straining.',
      },
      {
        question: 'Which race result gives the best tempo pace?',
        answer:
          'Any recent race you ran hard works, because the calculator converts it to a VDOT score and adjusts for distance. A race of about an hour, such as a 10K or half marathon, is closest to tempo effort, so it tends to be the most reliable.',
      },
    ],
    howTo: {
      name: 'How to calculate tempo pace',
      description:
        'Use a recent race time to estimate a realistic tempo run pace for threshold development.',
      steps: [
        { name: 'Enter race result', text: 'Input distance and finish time in the pace calculator.' },
        { name: 'Locate tempo/threshold zone', text: 'Use the Tempo range in the results, which is your threshold pace.' },
        { name: 'Use for workouts', text: 'Apply to tempo runs, cruise intervals, and progression runs.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'threshold-pace-calculator'),
    slug: 'threshold-pace-calculator',
    tool: 'pace',
    path: '/calculator/threshold-pace-calculator',
    title: 'Threshold Pace Calculator - Find Your LT Pace | TrainPace',
    description:
      'Threshold pace calculator. Turn race results into lactate threshold training paces for cruise intervals and steady threshold efforts.',
    h1: 'Threshold Pace Calculator',
    intro:
      'Threshold pace is the fastest pace you can hold for a long, controlled effort. Set it correctly and your workouts become repeatable and safer.',
    bullets: [
      'Threshold (LT) pace targets',
      'Great for cruise intervals and steady runs',
      'Based on your current race fitness',
    ],
    cta: { href: '/calculator', label: 'Calculate Threshold Pace' },
    faq: [
      {
        question: 'What is threshold pace in running?',
        answer:
          'Threshold pace is about the fastest pace at which your body can still clear lactate as quickly as it builds up. For trained runners it is close to the pace they could race for an hour.',
      },
      {
        question: 'How do I find my threshold pace without a lab test?',
        answer:
          'Use a recent race result, ideally one that took about an hour. If you have no race, warm up and run 30 minutes alone as hard as you can hold evenly: your average pace is a practical estimate.',
      },
      {
        question: 'Can I use a 5K time to find my threshold pace?',
        answer:
          'Yes. The calculator converts your 5K to a VDOT score and works out threshold pace from that, shown as Tempo in the results. Expect it to be slower than your 5K race pace.',
      },
      {
        question: 'What are good threshold workouts?',
        answer:
          'Try 20 minutes continuous at threshold pace, or cruise intervals such as 4 x 1 mile with 1 minute of easy jogging between them. Short rests let you run more time at the right effort.',
      },
      {
        question: 'How much threshold running should I do per week?',
        answer:
          'One session a week suits most runners. Daniels suggests keeping threshold running in a single session to about 10% of your weekly distance.',
      },
    ],
    howTo: {
      name: 'How to estimate threshold pace',
      description:
        'Calculate lactate threshold pacing from your most recent race result.',
      steps: [
        { name: 'Enter distance + time', text: 'Input your race distance and finish time.' },
        { name: 'Generate zones', text: 'Click calculate to see threshold targets.' },
        { name: 'Use in workouts', text: 'Apply threshold pace to cruise intervals and sustained efforts.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'mile-pace-calculator'),
    slug: 'mile-pace-calculator',
    tool: 'pace',
    path: '/calculator/mile-pace-calculator',
    title: 'Mile Pace Calculator - Convert Time to Pace (min/mile)',
    description:
      'Free mile pace calculator. Convert a 1-mile time into training paces and see how it relates to longer race performances.',
    h1: 'Mile Pace Calculator',
    intro:
      'A mile is a sharp fitness test. Use it to anchor interval work and track speed development.',
    bullets: [
      'Great for speed benchmarks',
      'Useful for interval pacing',
      'Converts to training zones',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '1.60934' },
  },
  {
    id: generatePageId('pace', '8k-pace-calculator'),
    slug: '8k-pace-calculator',
    tool: 'pace',
    path: '/calculator/8k-pace-calculator',
    title: '8K Pace Calculator - Training Paces from an 8K Time',
    description:
      '8K pace calculator. Enter your 8K time to generate VDOT-style training paces for easy runs, tempo, threshold, and intervals.',
    h1: '8K Pace Calculator',
    intro:
      'Use an 8K result to set realistic paces for threshold workouts and longer intervals.',
    bullets: [
      'Training zones from an 8K',
      'Min/km and min/mile',
      'Good predictor for threshold work',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '8' },
  },
  {
    id: generatePageId('pace', '15k-pace-calculator'),
    slug: '15k-pace-calculator',
    tool: 'pace',
    path: '/calculator/15k-pace-calculator',
    title: '15K Pace Calculator - Training Paces + Race Pace | TrainPace',
    description:
      '15K pace calculator. Convert a 15K race time into training paces for easy runs, tempo, threshold, and intervals.',
    h1: '15K Pace Calculator',
    intro:
      'A 15K sits between 10K and half marathon - great for estimating endurance and threshold fitness.',
    bullets: [
      'Bridges 10K and half',
      'Useful for tempo and steady runs',
      'Training zones included',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '15' },
  },
  {
    id: generatePageId('pace', '20k-pace-calculator'),
    slug: '20k-pace-calculator',
    tool: 'pace',
    path: '/calculator/20k-pace-calculator',
    title: '20K Pace Calculator - Training Zones and Race Pace',
    description:
      '20K pace calculator. Use a 20K time to estimate half marathon pacing and generate VDOT-style training paces.',
    h1: '20K Pace Calculator',
    intro:
      'A 20K is close enough to a half marathon to guide long-run pacing and threshold workouts.',
    bullets: [
      'Half-marathon-adjacent benchmark',
      'Great for long-run targets',
      'Training zones included',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '20' },
  },
  {
    id: generatePageId('pace', '30k-pace-calculator'),
    slug: '30k-pace-calculator',
    tool: 'pace',
    path: '/calculator/30k-pace-calculator',
    title: '30K Pace Calculator - Marathon Training Pace Targets',
    description:
      '30K pace calculator. Convert a 30K time into marathon training paces and long-run targets (min/km or min/mile).',
    h1: '30K Pace Calculator',
    intro:
      'A 30K effort is a marathon-specific benchmark. Use it to sanity-check marathon pacing and long-run efforts.',
    bullets: [
      'Marathon-specific benchmark',
      'Long-run pacing guidance',
      'Training zones included',
    ],
    cta: { href: '/calculator', label: 'Open the Pace Calculator' },
    initialInputs: { distance: '30' },
  },
  {
    id: generatePageId('pace', 'km-to-mile-pace-converter'),
    slug: 'km-to-mile-pace-converter',
    tool: 'pace',
    path: '/calculator/km-to-mile-pace-converter',
    title: 'KM to Mile Pace Converter - min/km to min/mile | TrainPace',
    description:
      'Convert min/km to min/mile (and back). Use the TrainPace calculator to view all training paces in your preferred units.',
    h1: 'KM to Mile Pace Converter',
    intro:
      'Training plans often mix units. Use the calculator to view every pace in min/km or min/mile.',
    bullets: [
      'Instant unit conversion',
      'Training zones in your units',
      'Avoids conversion mistakes',
    ],
    cta: { href: '/calculator', label: 'Convert Paces' },
  },
  {
    id: generatePageId('pace', 'sub-20-5k-pace'),
    slug: 'sub-20-5k-pace',
    tool: 'pace',
    path: '/calculator/sub-20-5k-pace',
    title: 'Sub-20 5K Pace - Required Pace and Training Zones',
    description:
      'Sub-20 5K pace guide. See the pace required to break 20 minutes and generate training paces to build toward the goal.',
    h1: 'Sub-20 5K Pace',
    intro:
      'Breaking 20 minutes requires both aerobic support and speed. Use training zones to balance easy volume with quality workouts.',
    bullets: [
      'Know the goal pace',
      'Build training zones from current fitness',
      'Use interval/threshold targets',
    ],
    cta: { href: '/calculator', label: 'Calculate Your Training Paces' },
    initialInputs: { distance: '5', minutes: '19', seconds: '59' },
  },
  {
    id: generatePageId('pace', 'sub-90-half-marathon-pace'),
    slug: 'sub-90-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-90-half-marathon-pace',
    title: 'Sub-90 Half Marathon Pace - Required Pace and Training Zones',
    description:
      'Sub-90 half marathon pace guide. See the required pace to break 1:30 and generate training paces to support the goal.',
    h1: 'Sub-90 Half Marathon Pace',
    intro:
      'A sub-90 half is a classic benchmark. Use threshold and tempo work plus consistent easy mileage to build toward it.',
    bullets: [
      'Know the required pace',
      'Train with threshold/tempo targets',
      'Keep easy days truly easy',
    ],
    cta: { href: '/calculator', label: 'Calculate Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '29', seconds: '59' },
  },
  {
    id: generatePageId('pace', 'sub-4-marathon-pace'),
    slug: 'sub-4-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-4-marathon-pace',
    title: 'Sub-4 Marathon Pace - Required Pace and Training Zones',
    description:
      'Sub-4 marathon pace guide. See the pace needed to break 4 hours and generate training paces for long runs, tempo, and threshold workouts.',
    h1: 'Sub-4 Marathon Pace',
    intro:
      'Breaking 4 is about endurance and discipline. Use training zones to build volume while keeping workouts appropriately controlled.',
    bullets: [
      'Know the required pace',
      'Long-run targets',
      'Fueling and course planning',
    ],
    cta: { href: '/calculator', label: 'Calculate Training Paces' },
    initialInputs: { distance: '42.195', hours: '3', minutes: '59', seconds: '59' },
  },

  // ==========================================================================
  // Marathon Time Goal Pages
  // ==========================================================================
  {
    id: generatePageId('pace', 'sub-3-marathon-pace'),
    slug: 'sub-3-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-3-marathon-pace',
    title: 'Sub-3 Hour Marathon Pace - Training Plan + Pace Chart',
    description:
      'Sub-3 marathon pace guide. Required pace is 4:16/km (6:52/mi). Get training zones, workout targets, and pacing strategy to break 3 hours.',
    h1: 'Sub-3 Hour Marathon Pace',
    intro:
      'Breaking 3 hours requires 4:16/km (6:52/mi) pace. This is an elite amateur goal that demands consistent training, smart pacing, and precise execution.',
    bullets: [
      'Required pace: 4:16/km or 6:52/mile',
      'Training zones for sub-3 fitness',
      'Pacing strategy and fueling tips',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-3 Training Paces' },
    initialInputs: { distance: '42.195', hours: '2', minutes: '59', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need to run sub-3?',
        answer:
          'You need to average 4:16/km (6:52/mile) or faster. Most successful sub-3 runners aim for 4:14-4:15/km to build in a small buffer.',
      },
      {
        question: 'How hard is it to run a sub-3 marathon?',
        answer:
          'Very hard. Only about 4% of male marathon finishers and less than 1% of female finishers break 3 hours. It requires consistent training of 80-100+ km/week for most runners.',
      },
      {
        question: 'What 5K or 10K time predicts sub-3?',
        answer:
          'A sub-18:30 5K or sub-38:00 10K suggests sub-3 marathon potential. A sub-1:25 half marathon is an even better predictor.',
      },
    ],
    howTo: {
      name: 'How to train for a sub-3 marathon',
      description:
        'Build the fitness and pacing skills to break 3 hours in the marathon.',
      steps: [
        { name: 'Build your base', text: 'Establish 80-100+ km weekly volume with mostly easy running.' },
        { name: 'Add quality workouts', text: 'Include tempo runs at 4:00-4:05/km and long runs with marathon pace segments.' },
        { name: 'Practice race pace', text: 'Run portions of long runs at 4:16/km to lock in the feel.' },
        { name: 'Execute on race day', text: 'Start at 4:16-4:17/km, stay patient, and negative split if possible.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-3-15-marathon-pace'),
    slug: 'sub-3-15-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-3-15-marathon-pace',
    title: 'Sub-3:15 Marathon Pace - Required Pace + Training Zones',
    description:
      'Sub-3:15 marathon pace guide. Required pace is 4:37/km (7:26/mi). Get training zones and workout targets to break 3 hours 15 minutes.',
    h1: 'Sub-3:15 Marathon Pace',
    intro:
      'Breaking 3:15 requires 4:37/km (7:26/mi) pace. This is a Boston Qualifying time for many age groups and a strong amateur achievement.',
    bullets: [
      'Required pace: 4:37/km or 7:26/mile',
      'Boston Qualifier for many age groups',
      'Training zones for sub-3:15 fitness',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-3:15 Training Paces' },
    initialInputs: { distance: '42.195', hours: '3', minutes: '14', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for sub-3:15?',
        answer:
          'You need to average 4:37/km (7:26/mile) or faster. Aim for 4:35/km to build in a small cushion.',
      },
      {
        question: 'Is sub-3:15 a Boston Qualifier?',
        answer:
          'Yes, for many age groups. Sub-3:15 qualifies men 45-49 and women 18-34 (with additional buffer time often needed).',
      },
      {
        question: 'What half marathon predicts sub-3:15?',
        answer:
          'A sub-1:32 half marathon suggests you have sub-3:15 marathon potential with proper marathon-specific training.',
      },
    ],
    howTo: {
      name: 'How to train for a sub-3:15 marathon',
      description:
        'Build fitness to break 3:15 in the marathon.',
      steps: [
        { name: 'Build mileage', text: 'Target 65-85 km/week with most runs at easy pace.' },
        { name: 'Add tempo work', text: 'Run tempo efforts at 4:20-4:25/km to build threshold.' },
        { name: 'Long runs with pace work', text: 'Include marathon pace segments in your long runs.' },
        { name: 'Race smart', text: 'Start conservatively and execute even splits.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-3-30-marathon-pace'),
    slug: 'sub-3-30-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-3-30-marathon-pace',
    title: 'Sub-3:30 Marathon Pace - Required Pace + Training Zones',
    description:
      'Sub-3:30 marathon pace guide. Required pace is 4:59/km (8:02/mi). Get training zones and pacing strategy to break 3 hours 30 minutes.',
    h1: 'Sub-3:30 Marathon Pace',
    intro:
      'Breaking 3:30 requires just under 5:00/km (8:02/mi) pace. This is a popular goal and Boston Qualifier for several age groups.',
    bullets: [
      'Required pace: 4:59/km or 8:02/mile',
      'Popular BQ time for many age groups',
      'Achievable with consistent training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-3:30 Training Paces' },
    initialInputs: { distance: '42.195', hours: '3', minutes: '29', seconds: '59' },
    faq: [
      {
        question: 'What pace is needed for sub-3:30?',
        answer:
          'You need to average 4:59/km (8:02/mile). Aim for 4:57/km to have a small buffer.',
      },
      {
        question: 'How many miles per week for sub-3:30?',
        answer:
          'Most runners need 50-70 km (30-45 miles) per week minimum. Quality matters as much as quantity.',
      },
      {
        question: 'What half marathon predicts sub-3:30?',
        answer:
          'A sub-1:40 half marathon indicates sub-3:30 potential. A 1:35-1:38 half gives you a comfortable buffer.',
      },
    ],
    howTo: {
      name: 'How to train for a sub-3:30 marathon',
      description:
        'Build the endurance and speed to break 3:30.',
      steps: [
        { name: 'Consistent mileage', text: 'Build to 50-70 km/week over several months.' },
        { name: 'Weekly long run', text: 'Progress long runs to 32-35 km, some with marathon pace.' },
        { name: 'Tempo workouts', text: 'Run 20-30 minute tempo efforts at 4:40-4:50/km.' },
        { name: 'Practice pacing', text: 'Know what 4:59/km feels like before race day.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-3-45-marathon-pace'),
    slug: 'sub-3-45-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-3-45-marathon-pace',
    title: 'Sub-3:45 Marathon Pace - Required Pace + Training Zones',
    description:
      'Sub-3:45 marathon pace guide. Required pace is 5:20/km (8:35/mi). Get training zones and strategy to break 3 hours 45 minutes.',
    h1: 'Sub-3:45 Marathon Pace',
    intro:
      'Breaking 3:45 requires 5:20/km (8:35/mi) pace. This is an achievable goal for dedicated recreational runners.',
    bullets: [
      'Required pace: 5:20/km or 8:35/mile',
      'Achievable intermediate goal',
      'Stepping stone to sub-3:30',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-3:45 Training Paces' },
    initialInputs: { distance: '42.195', hours: '3', minutes: '44', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-3:45 marathon?',
        answer:
          'Average 5:20/km (8:35/mile) or faster. Target 5:18/km for a small buffer.',
      },
      {
        question: 'What half marathon time predicts sub-3:45?',
        answer:
          'A sub-1:47 half marathon suggests sub-3:45 potential. Around 1:42-1:45 gives comfortable fitness.',
      },
    ],
    howTo: {
      name: 'How to run a sub-3:45 marathon',
      description:
        'Training approach to break 3:45 in the marathon.',
      steps: [
        { name: 'Build base', text: 'Run 40-60 km/week consistently for 3-4 months.' },
        { name: 'Long runs', text: 'Progress to 28-32 km long runs.' },
        { name: 'Quality sessions', text: 'Include tempo and marathon pace work weekly.' },
        { name: 'Race execution', text: 'Start at goal pace, fuel consistently, finish strong.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-4-30-marathon-pace'),
    slug: 'sub-4-30-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-4-30-marathon-pace',
    title: 'Sub-4:30 Marathon Pace - Required Pace + Training Zones',
    description:
      'Sub-4:30 marathon pace guide. Required pace is 6:24/km (10:18/mi). Training zones and pacing strategy for your first or fastest marathon.',
    h1: 'Sub-4:30 Marathon Pace',
    intro:
      'Breaking 4:30 requires 6:24/km (10:18/mi) pace. This is an excellent goal for intermediate marathoners.',
    bullets: [
      'Required pace: 6:24/km or 10:18/mile',
      'Great intermediate goal',
      'Focus on fueling and pacing',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-4:30 Training Paces' },
    initialInputs: { distance: '42.195', hours: '4', minutes: '29', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-4:30?',
        answer:
          'Average 6:24/km (10:18/mile). Give yourself a buffer by targeting 6:20/km.',
      },
      {
        question: 'Is sub-4:30 a good marathon time?',
        answer:
          'Yes! Sub-4:30 puts you in the top half of marathon finishers and shows solid endurance fitness.',
      },
    ],
    howTo: {
      name: 'How to run a sub-4:30 marathon',
      description:
        'Training and race strategy for sub-4:30.',
      steps: [
        { name: 'Build consistency', text: 'Run 4-5 days per week for several months.' },
        { name: 'Long runs', text: 'Build up to 25-30 km long runs.' },
        { name: 'Practice fueling', text: 'Take gels every 30-45 minutes in training.' },
        { name: 'Pace yourself', text: 'Start conservatively and stay consistent.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-5-marathon-pace'),
    slug: 'sub-5-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-5-marathon-pace',
    title: 'Sub-5 Hour Marathon Pace - Required Pace + Training Plan',
    description:
      'Sub-5 marathon pace guide. Required pace is 7:07/km (11:27/mi). Training zones and tips to break 5 hours in your marathon.',
    h1: 'Sub-5 Hour Marathon Pace',
    intro:
      'Breaking 5 hours requires 7:07/km (11:27/mi) pace. This is a great first marathon goal that\'s achievable with proper training.',
    bullets: [
      'Required pace: 7:07/km or 11:27/mile',
      'Great first marathon goal',
      'Focus on finishing strong',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-5 Training Paces' },
    initialInputs: { distance: '42.195', hours: '4', minutes: '59', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-5 marathon?',
        answer:
          'Average 7:07/km (11:27/mile). Target 7:00/km to build in a cushion.',
      },
      {
        question: 'Is sub-5 a good marathon time?',
        answer:
          'Absolutely! Finishing a marathon is an achievement. Sub-5 shows you trained properly and executed well.',
      },
      {
        question: 'How should I train for sub-5?',
        answer:
          'Focus on building endurance with long runs up to 25-28 km. Run most training at a comfortable, conversational pace.',
      },
    ],
    howTo: {
      name: 'How to run a sub-5 marathon',
      description:
        'Training approach for a sub-5 hour marathon.',
      steps: [
        { name: 'Build endurance', text: 'Run 4 days per week, gradually increasing long runs.' },
        { name: 'Stay consistent', text: 'Consistency matters more than speed.' },
        { name: 'Practice fueling', text: 'Learn to take gels and water during long runs.' },
        { name: 'Walk if needed', text: 'Planned walk breaks are fine - just keep moving forward.' },
      ],
    },
  },

  // ==========================================================================
  // Half Marathon Time Goal Pages
  // ==========================================================================
  {
    id: generatePageId('pace', 'sub-1-20-half-marathon-pace'),
    slug: 'sub-1-20-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-1-20-half-marathon-pace',
    title: 'Sub-1:20 Half Marathon Pace - Training Zones + Strategy',
    description:
      'Sub-1:20 half marathon pace guide. Required pace is 3:47/km (6:06/mi). Training zones and race strategy for elite amateur half marathon.',
    h1: 'Sub-1:20 Half Marathon Pace',
    intro:
      'Breaking 1:20 requires 3:47/km (6:06/mi) pace. This is a highly competitive time that demands serious training.',
    bullets: [
      'Required pace: 3:47/km or 6:06/mile',
      'Elite amateur achievement',
      'Requires high-volume training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-1:20 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '19', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-1:20 half?',
        answer:
          'Average 3:47/km (6:06/mile). Most aim for 3:45-3:46/km to build a cushion.',
      },
      {
        question: 'What 5K predicts sub-1:20 half?',
        answer:
          'A sub-17:00 5K suggests sub-1:20 half marathon potential.',
      },
    ],
    howTo: {
      name: 'How to run a sub-1:20 half marathon',
      description:
        'Training for an elite amateur half marathon time.',
      steps: [
        { name: 'High mileage', text: 'Run 80-100+ km/week consistently.' },
        { name: 'Speed work', text: 'Include VO2max intervals and threshold work.' },
        { name: 'Race tactics', text: 'Even pacing with a strong final 5K.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-1-30-half-marathon-pace'),
    slug: 'sub-1-30-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-1-30-half-marathon-pace',
    title: 'Sub-1:30 Half Marathon Pace - Training Zones + Plan',
    description:
      'Sub-1:30 half marathon pace guide. Required pace is 4:16/km (6:52/mi). Get training zones and race strategy to break 90 minutes.',
    h1: 'Sub-1:30 Half Marathon Pace',
    intro:
      'Breaking 90 minutes requires 4:16/km (6:52/mi) pace. This is a classic benchmark that requires dedicated training.',
    bullets: [
      'Required pace: 4:16/km or 6:52/mile',
      'Classic running milestone',
      'Requires consistent training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-90 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '29', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-1:30 half?',
        answer:
          'Average 4:16/km (6:52/mile). Target 4:14/km for a small buffer.',
      },
      {
        question: 'What 10K predicts sub-1:30 half?',
        answer:
          'A sub-40:00 10K suggests sub-90 half marathon fitness.',
      },
      {
        question: 'How many miles per week for sub-90?',
        answer:
          'Most runners need 50-70 km (30-45 miles) weekly minimum with quality threshold work.',
      },
    ],
    howTo: {
      name: 'How to run a sub-90 half marathon',
      description:
        'Training approach to break 90 minutes.',
      steps: [
        { name: 'Build base', text: 'Run 50-70 km/week consistently.' },
        { name: 'Tempo work', text: 'Regular threshold runs at 4:11-4:23/km.' },
        { name: 'Long runs', text: 'Build to 18-22 km long runs with pace work.' },
        { name: 'Race execution', text: 'Even splits or slight negative split.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-1-45-half-marathon-pace'),
    slug: 'sub-1-45-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-1-45-half-marathon-pace',
    title: 'Sub-1:45 Half Marathon Pace - Training Zones + Strategy',
    description:
      'Sub-1:45 half marathon pace guide. Required pace is 4:58/km (8:00/mi). Training zones and tips to break 1 hour 45 minutes.',
    h1: 'Sub-1:45 Half Marathon Pace',
    intro:
      'Breaking 1:45 requires just under 5:00/km (8:00/mi) pace. This is an achievable goal for dedicated recreational runners.',
    bullets: [
      'Required pace: 4:58/km or 8:00/mile',
      'Popular intermediate goal',
      'Stepping stone to sub-90',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-1:45 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '44', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-1:45 half?',
        answer:
          'Average 4:58/km (8:00/mile). Aim for 4:55/km for a comfortable buffer.',
      },
      {
        question: 'What 10K predicts sub-1:45 half?',
        answer:
          'A sub-47:00 10K indicates sub-1:45 half marathon potential.',
      },
    ],
    howTo: {
      name: 'How to run a sub-1:45 half marathon',
      description:
        'Training approach for sub-1:45.',
      steps: [
        { name: 'Consistent training', text: 'Run 4-5 days per week.' },
        { name: 'Build to 15-18 km long runs', text: 'Practice sustained running.' },
        { name: 'Add tempo work', text: 'Run 15-20 min tempos at 4:50-5:04/km.' },
        { name: 'Race smart', text: 'Start at goal pace and stay consistent.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-2-hour-half-marathon-pace'),
    slug: 'sub-2-hour-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-2-hour-half-marathon-pace',
    title: 'Sub-2 Hour Half Marathon Pace - Training Plan + Tips',
    description:
      'Sub-2 hour half marathon pace guide. Required pace is 5:41/km (9:09/mi). Training zones and strategy to break 2 hours.',
    h1: 'Sub-2 Hour Half Marathon Pace',
    intro:
      'Breaking 2 hours requires 5:41/km (9:09/mi) pace. This is an excellent first half marathon goal.',
    bullets: [
      'Required pace: 5:41/km or 9:09/mile',
      'Great first half marathon goal',
      'Achievable with consistent training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-2 Hour Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '59', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-2 hour half?',
        answer:
          'Average 5:41/km (9:09/mile). Target 5:38/km for a small buffer.',
      },
      {
        question: 'Is sub-2 hour a good half marathon time?',
        answer:
          'Yes! Breaking 2 hours is a significant achievement and shows solid running fitness.',
      },
      {
        question: 'How should I train for sub-2?',
        answer:
          'Run 4-5 days per week, build long runs to 16-18 km, and practice running at goal pace.',
      },
    ],
    howTo: {
      name: 'How to run a sub-2 hour half marathon',
      description:
        'Training approach for sub-2 hours.',
      steps: [
        { name: 'Build endurance', text: 'Progress long runs to 16-18 km.' },
        { name: 'Consistent running', text: 'Run 4-5 days per week for several months.' },
        { name: 'Practice race pace', text: 'Know what 5:41/km feels like.' },
        { name: 'Start conservative', text: 'Better to speed up late than slow down.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-2-15-half-marathon-pace'),
    slug: 'sub-2-15-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-2-15-half-marathon-pace',
    title: 'Sub-2:15 Half Marathon Pace - Training Zones + Tips',
    description:
      'Sub-2:15 half marathon pace guide. Required pace is 6:24/km (10:18/mi). Training zones for intermediate half marathon runners.',
    h1: 'Sub-2:15 Half Marathon Pace',
    intro:
      'Breaking 2:15 requires 6:24/km (10:18/mi) pace. This is a great intermediate goal before targeting sub-2.',
    bullets: [
      'Required pace: 6:24/km or 10:18/mile',
      'Good intermediate target',
      'Stepping stone to sub-2',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-2:15 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '2', minutes: '14', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-2:15 half?',
        answer:
          'Average 6:24/km (10:18/mile). Target 6:20/km for a buffer.',
      },
      {
        question: 'Is sub-2:15 a good beginner goal?',
        answer:
          'Yes! For newer runners, sub-2:15 is an achievable first half marathon goal.',
      },
    ],
    howTo: {
      name: 'How to run a sub-2:15 half marathon',
      description:
        'Training approach for sub-2:15.',
      steps: [
        { name: 'Build base', text: 'Run consistently 3-4 days per week.' },
        { name: 'Long runs', text: 'Build up to 14-16 km long runs.' },
        { name: 'Stay consistent', text: 'Consistency matters more than speed.' },
        { name: 'Race your pace', text: 'Start at 6:24/km and hold steady.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-2-30-half-marathon-pace'),
    slug: 'sub-2-30-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-2-30-half-marathon-pace',
    title: '2:30 Half Marathon Pace Chart: Sub-2:30 Pace & Splits',
    description:
      'A 2:30 half marathon is 7:07/km (11:27/mi). See the pace chart for 2:10 to 2:50 finishes, 5 km splits, and training tips for breaking 2:30.',
    h1: 'Sub-2:30 Half Marathon Pace',
    intro:
      'Breaking 2:30 requires 7:07/km (11:27/mi) pace. This is a realistic first half marathon goal.',
    bullets: [
      'Required pace: 7:07/km or 11:27/mile',
      'Great first half marathon goal',
      'Focus on finishing strong',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-2:30 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '2', minutes: '29', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-2:30 half?',
        answer:
          'Average 7:07/km (11:27/mile). Give yourself cushion with 7:00/km.',
      },
      {
        question: 'Can I walk and still break 2:30?',
        answer:
          'Short walk breaks are fine. Use a run-walk strategy (run 4-5 min, walk 1 min) if needed.',
      },
    ],
    howTo: {
      name: 'How to run a sub-2:30 half marathon',
      description:
        'Training approach for sub-2:30.',
      steps: [
        { name: 'Build slowly', text: 'Start running 3 days per week.' },
        { name: 'Long runs', text: 'Build up to 12-14 km long runs.' },
        { name: 'Run-walk is okay', text: 'Use walk breaks if they help you go farther.' },
        { name: 'Pace yourself', text: 'Start easy and finish strong.' },
      ],
    },
  },

  // ==========================================================================
  // 5K Time Goal Pages
  // ==========================================================================
  {
    id: generatePageId('pace', 'sub-18-5k-pace'),
    slug: 'sub-18-5k-pace',
    tool: 'pace',
    path: '/calculator/sub-18-5k-pace',
    title: 'Sub-18 Minute 5K Pace - Training Plan + Workouts | TrainPace',
    description:
      'Sub-18 5K pace guide. Required pace is 3:36/km (5:47/mi). Training zones and interval workouts to break 18 minutes.',
    h1: 'Sub-18 Minute 5K Pace',
    intro:
      'Breaking 18 minutes requires 3:36/km (5:47/mi) pace. This is a competitive goal that requires speed work and race experience.',
    bullets: [
      'Required pace: 3:36/km or 5:47/mile',
      'Competitive club-level time',
      'Requires structured speed work',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-18 Training Paces' },
    initialInputs: { distance: '5', minutes: '17', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-18 5K?',
        answer:
          'Average 3:36/km (5:47/mile). Most aim for 3:34-3:35/km to have a buffer.',
      },
      {
        question: 'How do I train for sub-18?',
        answer:
          'Combine interval training (400m-1000m repeats), tempo runs, and easy mileage. Volume of 50-70 km/week typically needed.',
      },
    ],
    howTo: {
      name: 'How to run a sub-18 5K',
      description:
        'Training approach for sub-18 minutes.',
      steps: [
        { name: 'Build aerobic base', text: 'Run 50+ km/week with mostly easy running.' },
        { name: 'Interval training', text: 'Run 400m-1K repeats at faster than race pace.' },
        { name: 'Tempo runs', text: 'Regular threshold work at 3:50-4:00/km.' },
        { name: 'Race tactics', text: 'Even pacing or slight negative split.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-25-5k-pace'),
    slug: 'sub-25-5k-pace',
    tool: 'pace',
    path: '/calculator/sub-25-5k-pace',
    title: 'Sub-25 Minute 5K Pace - Training Plan + Tips | TrainPace',
    description:
      'Sub-25 5K pace guide. Required pace is 5:00/km (8:03/mi). Training zones and tips to break 25 minutes in the 5K.',
    h1: 'Sub-25 Minute 5K Pace',
    intro:
      'Breaking 25 minutes requires exactly 5:00/km (8:03/mi) pace. This is a satisfying milestone for recreational runners.',
    bullets: [
      'Required pace: 5:00/km or 8:03/mile',
      'Popular recreational milestone',
      'Achievable with consistent training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-25 Training Paces' },
    initialInputs: { distance: '5', minutes: '24', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-25 5K?',
        answer:
          'Average 5:00/km (8:03/mile). Target 4:55/km for a comfortable cushion.',
      },
      {
        question: 'How long to get to sub-25?',
        answer:
          'Varies by starting fitness. Many runners can achieve sub-25 within 3-6 months of consistent training.',
      },
    ],
    howTo: {
      name: 'How to run a sub-25 5K',
      description:
        'Training approach for sub-25 minutes.',
      steps: [
        { name: 'Run consistently', text: 'Run 3-4 days per week.' },
        { name: 'Add one faster run', text: 'Include intervals or tempo once per week.' },
        { name: 'Build to 8-10 km long runs', text: 'Endurance helps speed.' },
        { name: 'Practice race pace', text: 'Know what 5:00/km feels like.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-30-5k-pace'),
    slug: 'sub-30-5k-pace',
    tool: 'pace',
    path: '/calculator/sub-30-5k-pace',
    title: 'Sub-30 Minute 5K Pace - Training Plan + Tips | TrainPace',
    description:
      'Sub-30 5K pace guide. Required pace is 6:00/km (9:39/mi). Training tips to break 30 minutes in your first 5K.',
    h1: 'Sub-30 Minute 5K Pace',
    intro:
      'Breaking 30 minutes requires 6:00/km (9:39/mi) pace. This is an excellent first 5K goal.',
    bullets: [
      'Required pace: 6:00/km or 9:39/mile',
      'Great first 5K goal',
      'Focus on consistent running',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-30 Training Paces' },
    initialInputs: { distance: '5', minutes: '29', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-30 5K?',
        answer:
          'Average 6:00/km (9:39/mile). Aim for 5:55/km for a small buffer.',
      },
      {
        question: 'Is sub-30 a good 5K time?',
        answer:
          'Yes! Breaking 30 minutes is a meaningful achievement for beginner runners.',
      },
    ],
    howTo: {
      name: 'How to run a sub-30 5K',
      description:
        'Training approach for sub-30 minutes.',
      steps: [
        { name: 'Run regularly', text: 'Run 3 days per week.' },
        { name: 'Build up to running 5K', text: 'Use run-walk intervals if needed.' },
        { name: 'Gradually increase pace', text: 'As fitness improves, speed follows.' },
        { name: 'Run your own race', text: 'Don\'t go out too fast.' },
      ],
    },
  },

  // ==========================================================================
  // 10K Time Goal Pages
  // ==========================================================================
  {
    id: generatePageId('pace', 'sub-40-10k-pace'),
    slug: 'sub-40-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-40-10k-pace',
    title: 'Sub-40 Minute 10K Pace - Training Plan + Workouts',
    description:
      'Sub-40 10K pace guide. Required pace is 4:00/km (6:26/mi). Training zones and workouts to break 40 minutes.',
    h1: 'Sub-40 Minute 10K Pace',
    intro:
      'Breaking 40 minutes requires 4:00/km (6:26/mi) pace. This is a competitive time that requires dedicated training.',
    bullets: [
      'Required pace: 4:00/km or 6:26/mile',
      'Competitive club-level time',
      'Requires structured training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-40 Training Paces' },
    initialInputs: { distance: '10', minutes: '39', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-40 10K?',
        answer:
          'Average 4:00/km (6:26/mile). Aim for 3:58/km for a buffer.',
      },
      {
        question: 'What 5K predicts sub-40 10K?',
        answer:
          'A sub-19:00 5K suggests sub-40 10K potential.',
      },
    ],
    howTo: {
      name: 'How to run a sub-40 10K',
      description:
        'Training approach for sub-40 minutes.',
      steps: [
        { name: 'Build mileage', text: 'Run 50-70 km/week consistently.' },
        { name: 'Tempo work', text: 'Regular tempo runs at 4:07-4:19/km.' },
        { name: 'Intervals', text: 'Include 1K repeats at 3:45-3:50/km.' },
        { name: 'Race smart', text: 'Even pacing throughout.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-45-10k-pace'),
    slug: 'sub-45-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-45-10k-pace',
    title: 'Sub-45 Minute 10K Pace - Training Plan + Tips | TrainPace',
    description:
      'Sub-45 10K pace guide. Required pace is 4:30/km (7:15/mi). Training zones to break 45 minutes in the 10K.',
    h1: 'Sub-45 Minute 10K Pace',
    intro:
      'Breaking 45 minutes requires 4:30/km (7:15/mi) pace. This is a great intermediate goal.',
    bullets: [
      'Required pace: 4:30/km or 7:15/mile',
      'Popular intermediate milestone',
      'Stepping stone to sub-40',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-45 Training Paces' },
    initialInputs: { distance: '10', minutes: '44', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-45 10K?',
        answer:
          'Average 4:30/km (7:15/mile). Target 4:27/km for a small buffer.',
      },
      {
        question: 'What 5K predicts sub-45 10K?',
        answer:
          'A sub-21:30 5K suggests sub-45 10K potential.',
      },
    ],
    howTo: {
      name: 'How to run a sub-45 10K',
      description:
        'Training approach for sub-45.',
      steps: [
        { name: 'Run 4-5 days/week', text: 'Build consistent training habits.' },
        { name: 'One tempo run weekly', text: 'Run 15-20 min at 4:37-4:50/km.' },
        { name: 'Long runs', text: 'Build to 14-16 km long runs.' },
        { name: 'Practice race pace', text: 'Know what 4:30/km feels like.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-50-10k-pace'),
    slug: 'sub-50-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-50-10k-pace',
    title: 'Sub-50 Minute 10K Pace - Training Plan + Tips | TrainPace',
    description:
      'Sub-50 10K pace guide. Required pace is 5:00/km (8:03/mi). Training zones and tips to break 50 minutes.',
    h1: 'Sub-50 Minute 10K Pace',
    intro:
      'Breaking 50 minutes requires exactly 5:00/km (8:03/mi) pace. This is an excellent goal for recreational runners.',
    bullets: [
      'Required pace: 5:00/km or 8:03/mile',
      'Popular recreational milestone',
      'Achievable with consistent training',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-50 Training Paces' },
    initialInputs: { distance: '10', minutes: '49', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-50 10K?',
        answer:
          'Average 5:00/km (8:03/mile). Target 4:55/km for a comfortable buffer.',
      },
      {
        question: 'What 5K predicts sub-50 10K?',
        answer:
          'A sub-24:00 5K suggests sub-50 10K potential.',
      },
    ],
    howTo: {
      name: 'How to run a sub-50 10K',
      description:
        'Training approach for sub-50.',
      steps: [
        { name: 'Run consistently', text: 'Run 3-4 days per week.' },
        { name: 'Build to 12 km long runs', text: 'Endurance helps speed.' },
        { name: 'One faster run weekly', text: 'Include tempo or intervals.' },
        { name: 'Start conservatively', text: 'Even pacing is key.' },
      ],
    },
  },
  {
    id: generatePageId('pace', 'sub-60-10k-pace'),
    slug: 'sub-60-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-60-10k-pace',
    title: 'Sub-60 Minute 10K Pace - Training Plan + Tips | TrainPace',
    description:
      'Sub-60 10K pace guide. Required pace is 6:00/km (9:39/mi). Training tips to break 1 hour in the 10K.',
    h1: 'Sub-60 Minute 10K Pace',
    intro:
      'Breaking 60 minutes requires 6:00/km (9:39/mi) pace. This is a great first 10K goal.',
    bullets: [
      'Required pace: 6:00/km or 9:39/mile',
      'Great first 10K goal',
      'Focus on consistent running',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-60 Training Paces' },
    initialInputs: { distance: '10', minutes: '59', seconds: '59' },
    faq: [
      {
        question: 'What pace for sub-60 10K?',
        answer:
          'Average 6:00/km (9:39/mile). Target 5:55/km for a small buffer.',
      },
      {
        question: 'Is sub-60 a good 10K time?',
        answer:
          'Yes! Breaking an hour is a meaningful achievement for beginner to intermediate runners.',
      },
    ],
    howTo: {
      name: 'How to run a sub-60 10K',
      description:
        'Training approach for sub-60.',
      steps: [
        { name: 'Build endurance', text: 'Run 3 days per week consistently.' },
        { name: 'Progress slowly', text: 'Add distance gradually each week.' },
        { name: 'Practice 10K distance', text: 'Run at least one 10K before race day.' },
        { name: 'Pace yourself', text: 'Start at 6:00/km and hold steady.' },
      ],
    },
  },

  // ===========================================================================
  // Goal-time gap fill. Paces, zones and equivalents come from the app's own
  // calculateTrainingPaces() and VDOT predictRaceTime(), so the page and the
  // calculator beside it agree.
  // ===========================================================================
  {
    id: generatePageId('pace', 'sub-22-5k-pace'),
    slug: 'sub-22-5k-pace',
    tool: 'pace',
    path: '/calculator/sub-22-5k-pace',
    title: 'Sub-22 Minute 5K Pace - Splits + Training Zones | TrainPace',
    description:
      'Sub-22 5K pace guide. Required pace is 4:24/km (7:04/mi). Training zones, track splits, and workouts to break 22 minutes.',
    h1: 'Sub-22 Minute 5K Pace',
    intro:
      'Breaking 22 minutes requires 4:24/km (7:04/mi), or 1:45 per 400m lap. It sits between a solid first-year time and the sub-20 benchmark, and it rewards steady pacing more than a fast start.',
    bullets: [
      'Required pace: 4:24/km or 7:04/mile',
      'Splits: 1:45 per 400m, 8:48 at 2 km, 13:12 at 3 km',
      'Calculator easy range for this goal: 5:16-5:43/km',
      'Equivalent fitness: about 45:37 for 10K (VDOT 44.5)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-22 Training Paces' },
    initialInputs: { distance: '5', minutes: '21', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-22 5K?',
        answer:
          'An average of 4:24 per km or 7:04 per mile. Many runners aim for 4:22/km so a slow kilometre does not cost the goal.',
      },
      {
        question: 'What 10K time suggests I can break 22 minutes for 5K?',
        answer:
          'By VDOT equivalence, a 22:00 5K matches about 45:37 for 10K and 1:41 for the half marathon. If your recent 10K is near 45-46 minutes, sub-22 is a realistic target.',
      },
      {
        question: 'What workouts help break 22 minutes?',
        answer:
          'Intervals of 400m-1 km at 3:57-4:24/km with equal-time jog recovery, one tempo run at 4:40-4:54/km, and mostly easy running at 5:16-5:43/km. Those are the ranges the TrainPace calculator gives for a 22:00 5K.',
      },
    ],
    howTo: {
      name: 'How to run a sub-22 5K',
      description: 'Training approach for breaking 22 minutes.',
      steps: [
        { name: 'Set zones from a current time', text: 'Enter a recent 5K or 10K in the calculator and train at those paces, not goal pace.' },
        { name: 'Run one interval session a week', text: 'Repeat 400m-1 km at interval pace with equal jog recovery.' },
        { name: 'Add a tempo run', text: 'Hold tempo pace for 15-25 minutes once a week.' },
        { name: 'Pace the race evenly', text: 'Pass 1 km at about 4:24, not 4:10. The last kilometre is where sub-22 is decided.' },
      ],
    },
    relatedPageIds: ['pace:sub-20-5k-pace', 'pace:sub-25-5k-pace'],
  },
  {
    id: generatePageId('pace', 'sub-35-10k-pace'),
    slug: 'sub-35-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-35-10k-pace',
    title: 'Sub-35 Minute 10K Pace - Splits + Training Zones | TrainPace',
    description:
      'Sub-35 10K pace guide. Required pace is 3:30/km (5:37/mi). Training zones, splits, and the workouts behind a sub-35 10K.',
    h1: 'Sub-35 Minute 10K Pace',
    intro:
      'Breaking 35 minutes requires 3:30/km (5:37/mi) for the full 10 km, which is 17:30 through 5K. It is a competitive club-level time that usually takes years of consistent volume and structured speed work.',
    bullets: [
      'Required pace: 3:30/km or 5:37/mile',
      'Splits: 17:30 at 5 km, 1:24 per 400m',
      'Calculator tempo range for this goal: 3:38-3:49/km',
      'Equivalent fitness: about 16:52 for 5K and 1:17:19 for the half (VDOT 60.7)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-35 Training Paces' },
    initialInputs: { distance: '10', minutes: '34', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-35 10K?',
        answer:
          'An average of 3:30 per km or 5:37 per mile, which is 17:30 at halfway.',
      },
      {
        question: 'What 5K time suggests sub-35 10K fitness?',
        answer:
          'By VDOT equivalence, a 35:00 10K matches about 16:52 for 5K. A recent 5K near 17 minutes suggests sub-35 is within reach.',
      },
      {
        question: 'How should I train for a sub-35 10K?',
        answer:
          'Combine threshold work at 3:38-3:49/km, intervals at 3:09-3:30/km, and a large base of easy running at 4:12-4:33/km. Those are the TrainPace calculator ranges for a 35:00 10K.',
      },
    ],
    howTo: {
      name: 'How to run a sub-35 10K',
      description: 'Training approach for breaking 35 minutes.',
      steps: [
        { name: 'Build volume first', text: 'Sub-35 needs a consistent aerobic base, mostly at easy pace.' },
        { name: 'Train threshold weekly', text: 'Run 20-30 minutes at tempo pace, continuous or as cruise intervals.' },
        { name: 'Add VO2max intervals', text: 'Repeat 800m-1 km at interval pace with short jog recoveries.' },
        { name: 'Race to halfway in 17:30', text: 'An even first half leaves room to close in the last 2 km.' },
      ],
    },
    relatedPageIds: ['pace:sub-40-10k-pace', 'pace:sub-18-5k-pace'],
  },
  {
    id: generatePageId('pace', 'sub-55-10k-pace'),
    slug: 'sub-55-10k-pace',
    tool: 'pace',
    path: '/calculator/sub-55-10k-pace',
    title: 'Sub-55 Minute 10K Pace - Splits + Training Zones | TrainPace',
    description:
      'Sub-55 10K pace guide. Required pace is 5:30/km (8:51/mi). Training zones and tips to break 55 minutes in the 10K.',
    h1: 'Sub-55 Minute 10K Pace',
    intro:
      'Breaking 55 minutes requires 5:30/km (8:51/mi), or 27:30 at halfway. It is a natural next target once a sub-60 10K feels comfortable.',
    bullets: [
      'Required pace: 5:30/km or 8:51/mile',
      'Splits: 27:30 at 5 km, 2:12 per 400m',
      'Calculator easy range for this goal: 6:36-7:09/km',
      'Equivalent fitness: about 26:29 for 5K (VDOT 35.8)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-55 Training Paces' },
    initialInputs: { distance: '10', minutes: '54', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-55 10K?',
        answer:
          'An average of 5:30 per km or 8:51 per mile, which is 27:30 at 5 km.',
      },
      {
        question: 'What 5K time suggests I can break 55 minutes for 10K?',
        answer:
          'By VDOT equivalence, a 55:00 10K matches about 26:29 for 5K and just over 2 hours for the half marathon.',
      },
      {
        question: 'How fast should my easy runs be for a sub-55 10K?',
        answer:
          'The TrainPace calculator gives 6:36-7:09/km for easy running at this goal, about a minute per km slower than race pace. Most weekly running should feel conversational.',
      },
    ],
    howTo: {
      name: 'How to run a sub-55 10K',
      description: 'Training approach for breaking 55 minutes.',
      steps: [
        { name: 'Run 3-4 times a week', text: 'Consistency matters more than any single workout at this level.' },
        { name: 'Add one tempo run', text: 'Run 15-20 minutes at 5:34-5:50/km once a week.' },
        { name: 'Extend the long run', text: 'Build an easy long run to 12-14 km so 10 km feels short.' },
        { name: 'Start at goal pace', text: 'Hold 5:30/km for the first 5 km before speeding up.' },
      ],
    },
    relatedPageIds: ['pace:sub-60-10k-pace', 'pace:sub-50-10k-pace'],
  },
  {
    id: generatePageId('pace', 'sub-1-40-half-marathon-pace'),
    slug: 'sub-1-40-half-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-1-40-half-marathon-pace',
    title: 'Sub-1:40 Half Marathon Pace - Splits + Zones | TrainPace',
    description:
      'Sub-1:40 half marathon pace guide. Required pace is 4:44/km (7:37/mi). Training zones, splits, and equivalent race times.',
    h1: 'Sub-1:40 Half Marathon Pace',
    intro:
      'Breaking 1:40 requires 4:44/km (7:37/mi) for 21.1 km. It is the step between the popular sub-1:45 goal and the sub-90 benchmark.',
    bullets: [
      'Required pace: 4:44/km or 7:37/mile',
      'Splits: 23:41 at 5 km, 47:23 at 10 km, 1:11:05 at 15 km',
      'Calculator tempo range for this goal: 4:37-4:51/km',
      'Equivalent fitness: about 21:46 for 5K, 45:07 for 10K (VDOT 45.1)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-1:40 Training Paces' },
    initialInputs: { distance: '21.0975', hours: '1', minutes: '39', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-1:40 half marathon?',
        answer:
          'An average of 4:44 per km or 7:37 per mile. That puts you through 10 km in about 47:23.',
      },
      {
        question: 'What 10K time predicts a sub-1:40 half marathon?',
        answer:
          'By VDOT equivalence, a 1:40:00 half matches about 45:07 for 10K and 21:46 for 5K. A recent 10K under 45 minutes makes sub-1:40 a realistic goal.',
      },
      {
        question: 'What marathon time does a 1:40 half suggest?',
        answer:
          'VDOT predicts about 3:28 from a 1:40 half, assuming you have done the long runs and fueling that a marathon needs.',
      },
    ],
    howTo: {
      name: 'How to run a sub-1:40 half marathon',
      description: 'Training approach for breaking 1:40.',
      steps: [
        { name: 'Build the long run', text: 'Work up to 18-21 km at easy pace (5:41-6:09/km).' },
        { name: 'Run threshold weekly', text: 'Hold 4:37-4:51/km for 20-30 minutes, continuous or broken.' },
        { name: 'Practice goal pace', text: 'Include 6-10 km at 4:44/km inside a long run in the final month.' },
        { name: 'Fuel and pace evenly', text: 'Take carbs around 45-60 minutes and pass 10 km near 47:20.' },
      ],
    },
    relatedPageIds: ['pace:sub-1-45-half-marathon-pace', 'pace:sub-1-30-half-marathon-pace'],
  },
  {
    id: generatePageId('pace', 'sub-2-45-marathon-pace'),
    slug: 'sub-2-45-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-2-45-marathon-pace',
    title: 'Sub-2:45 Marathon Pace - Splits + Training Zones | TrainPace',
    description:
      'Sub-2:45 marathon pace guide. Required pace is 3:54/km (6:17/mi). Training zones, splits, and the half marathon time it takes.',
    h1: 'Sub-2:45 Marathon Pace',
    intro:
      'Breaking 2:45 requires 3:54/km (6:17/mi) for 42.2 km, about 1:22:30 at halfway. It is a sub-elite amateur goal built on high mileage, long marathon-pace sessions, and careful fueling.',
    bullets: [
      'Required pace: 3:54/km or 6:17/mile',
      'Splits: 19:33 per 5 km, 1:22:30 at halfway',
      'Calculator easy range for this goal: 4:41-5:05/km',
      'Equivalent fitness: about 1:18:56 for the half, 35:43 for 10K (VDOT 59.3)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-2:45 Training Paces' },
    initialInputs: { distance: '42.195', hours: '2', minutes: '44', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-2:45 marathon?',
        answer:
          'An average of 3:54 per km or 6:17 per mile, with the halfway mark at about 1:22:30.',
      },
      {
        question: 'What half marathon time do I need for a sub-2:45 marathon?',
        answer:
          'By VDOT equivalence, a 2:45 marathon matches about 1:18:56 for the half. That assumes full marathon training; a fast half alone does not guarantee the marathon.',
      },
      {
        question: 'How should I fuel a 2:45 marathon?',
        answer:
          'Plan carbohydrate across the whole race rather than waiting until late. Use the TrainPace fuel planner to estimate carbs per hour and gel timing for your finish time, and rehearse it in long runs.',
      },
    ],
    howTo: {
      name: 'How to run a sub-2:45 marathon',
      description: 'Training approach for breaking 2:45.',
      steps: [
        { name: 'Prove the half first', text: 'Race a half near 1:19 or faster during the build.' },
        { name: 'Run long marathon-pace sessions', text: 'Build to 16-25 km at 3:54/km inside long runs.' },
        { name: 'Keep easy days easy', text: 'Most mileage at 4:41-5:05/km so the key sessions stay high quality.' },
        { name: 'Fuel and pace evenly', text: 'Pass halfway near 1:22:30 and follow a practiced fueling plan.' },
      ],
    },
    relatedPageIds: ['pace:sub-3-marathon-pace', 'pace:sub-1-20-half-marathon-pace'],
  },
  {
    id: generatePageId('pace', 'sub-3-10-marathon-pace'),
    slug: 'sub-3-10-marathon-pace',
    tool: 'pace',
    path: '/calculator/sub-3-10-marathon-pace',
    title: 'Sub-3:10 Marathon Pace - Splits + Training Zones | TrainPace',
    description:
      'Sub-3:10 marathon pace guide. Required pace is 4:30/km (7:14/mi). Training zones, splits, and the half marathon time it takes.',
    h1: 'Sub-3:10 Marathon Pace',
    intro:
      'Breaking 3:10 requires 4:30/km (7:14/mi), a round 22:30 per 5 km and 1:35 at halfway. The even numbers make it one of the easiest marathon goals to pace by watch.',
    bullets: [
      'Required pace: 4:30/km or 7:14/mile',
      'Splits: 22:30 per 5 km, 1:35:00 at halfway, 3:00:00 at 40 km',
      'Calculator easy range for this goal: 5:24-5:51/km',
      'Equivalent fitness: about 1:31:12 for the half, 41:11 for 10K (VDOT 50.2)',
    ],
    cta: { href: '/calculator', label: 'Calculate Sub-3:10 Training Paces' },
    initialInputs: { distance: '42.195', hours: '3', minutes: '9', seconds: '59' },
    faq: [
      {
        question: 'What pace do I need for a sub-3:10 marathon?',
        answer:
          'An average of 4:30 per km or 7:14 per mile: 22:30 every 5 km and 1:35:00 at halfway.',
      },
      {
        question: 'What half marathon time do I need for a sub-3:10 marathon?',
        answer:
          'By VDOT equivalence, a 3:10 marathon matches about 1:31:12 for the half and 41:11 for 10K, assuming the long runs and fueling are in place.',
      },
      {
        question: 'Is sub-3:10 a Boston qualifying time?',
        answer:
          'It depends on your age group, sex, and the current year\'s standards and cutoff, which change. Check the Boston Athletic Association\'s published standards for your category before choosing a goal.',
      },
    ],
    howTo: {
      name: 'How to run a sub-3:10 marathon',
      description: 'Training approach for breaking 3:10.',
      steps: [
        { name: 'Set zones from a recent race', text: 'A half near 1:31 or a 10K near 41 minutes is the right starting point.' },
        { name: 'Build long runs to 30-32 km', text: 'Run them mostly at easy pace (5:24-5:51/km).' },
        { name: 'Add marathon-pace blocks', text: 'Finish some long runs with 10-16 km at 4:30/km.' },
        { name: 'Pace by 5 km splits', text: 'Aim for 22:30 per 5 km and resist banking time early.' },
      ],
    },
    relatedPageIds: ['pace:sub-3-15-marathon-pace', 'pace:sub-3-marathon-pace'],
  },

  // ===========================================================================
  // Competitor comparison pages
  // ===========================================================================
  {
    id: generatePageId('pace', 'trainpace-vs-runna'),
    slug: 'trainpace-vs-runna',
    tool: 'pace',
    path: '/calculator/trainpace-vs-runna',
    title: 'TrainPace vs Runna - Free Plans & Paces | TrainPace',
    description:
      'TrainPace vs Runna compared. TrainPace is a free, no-app toolkit for self-coached runners: training paces, plans, GPX course pacing, and race fueling.',
    h1: 'TrainPace vs. Runna',
    intro:
      'Runna is a paid app with adaptive plans and audio-guided workouts. TrainPace is a free, no-signup web toolkit that gives you the training paces, plan, course pacing, and fueling strategy without a subscription.',
    bullets: [
      'TrainPace is free with no app or subscription; Runna is a paid mobile subscription',
      'Both build structured running plans from your goal race and fitness',
      'TrainPace adds VDOT pace zones, GPX course pacing, and an AI fuel planner Runna does not have',
      'Runna offers adaptive plans, audio guidance, and device sync that TrainPace does not',
      'Use your Strava or Garmin GPX export in TrainPace to analyze your race course',
    ],
    cta: { href: '/plan', label: 'Build a Free Training Plan' },
    faq: [
      {
        question: 'Is TrainPace a free alternative to Runna?',
        answer:
          'Yes. TrainPace is completely free with no app download or subscription. You can generate a periodized training plan, calculate VDOT-based paces, analyze your race course elevation, and plan race fueling without paying anything.',
      },
      {
        question: 'What does Runna do that TrainPace does not?',
        answer:
          'Runna is a native mobile app with adaptive plans that adjust automatically, audio-guided workouts, strength plans, and direct device sync with Garmin and Apple Watch. TrainPace is a web tool and does not record activities or sync from a watch automatically.',
      },
      {
        question: 'What does TrainPace do that Runna does not?',
        answer:
          'TrainPace includes a VDOT race-time predictor, GPX course pacing that adjusts effort for hills, and an AI race-day fuel planner. All of it is free and needs no login for the core tools.',
      },
      {
        question: 'Can I use TrainPace and Runna together?',
        answer:
          'Yes. Many runners follow a plan in one tool and use TrainPace to check training paces, analyze a specific race course from a GPX file, and dial in fueling.',
      },
    ],
  },
  {
    id: generatePageId('pace', 'free-runna-alternative'),
    slug: 'free-runna-alternative',
    tool: 'pace',
    path: '/calculator/free-runna-alternative',
    title: 'Free Runna Alternative for Runners | TrainPace',
    description:
      'Looking for a free Runna alternative? TrainPace gives self-coached runners training plans, VDOT paces, GPX course pacing, and race fueling at no cost.',
    h1: 'A Free Runna Alternative',
    intro:
      'If you want structured training without a monthly subscription, TrainPace is a free alternative to Runna. Generate a plan, set your training paces, analyze your race course, and plan fueling in the browser.',
    bullets: [
      'No subscription and no app install required',
      'Periodized training plans from your goal race and available days',
      'VDOT-style pace zones and race-time predictions',
      'GPX elevation analysis with hill-adjusted pacing',
      'AI race-day fuel planner for gels and carbs',
    ],
    cta: { href: '/plan', label: 'Build a Free Training Plan' },
    faq: [
      {
        question: 'Is there a truly free alternative to Runna?',
        answer:
          'TrainPace is free to use with no paywall on its core tools. You can build a training plan, calculate paces, analyze a course, and plan fueling without paying.',
      },
      {
        question: 'Do I need an account to use TrainPace?',
        answer:
          'No. The pace calculator, VDOT calculator, GPX analysis, and fuel planner work without an account. Signing in with Google lets you save plans and routes to your dashboard.',
      },
      {
        question: 'Does the free plan adapt to my runs like Runna?',
        answer:
          'TrainPace does not sync from your watch to auto-adapt. You can regenerate your paces and plan any time you run a new race or time trial to keep them current.',
      },
    ],
  },
  {
    id: generatePageId('pace', 'trainpace-vs-trainingpeaks'),
    slug: 'trainpace-vs-trainingpeaks',
    tool: 'pace',
    path: '/calculator/trainpace-vs-trainingpeaks',
    title: 'TrainPace vs TrainingPeaks - Free Option | TrainPace',
    description:
      'TrainPace vs TrainingPeaks compared. TrainPace is the free, simple option for self-coached runners who do not need coach tools or training-load analytics.',
    h1: 'TrainPace vs. TrainingPeaks',
    intro:
      'TrainingPeaks is a deep, paid platform built for coached athletes and training-load analytics. TrainPace is the free, straightforward option for self-coached runners who just want paces, a plan, course pacing, and fueling.',
    bullets: [
      'TrainPace is free; TrainingPeaks premium is a paid subscription',
      'TrainingPeaks offers coach-athlete tools, TSS, and the Performance Management Chart',
      'TrainPace focuses on simple, science-backed paces and plans without the learning curve',
      'TrainPace adds GPX course pacing and an AI fuel planner out of the box',
      'Best for self-coached runners who do not need multi-sport training-load tracking',
    ],
    cta: { href: '/plan', label: 'Build a Free Training Plan' },
    faq: [
      {
        question: 'Is TrainPace a free alternative to TrainingPeaks?',
        answer:
          'Yes, for the self-coached runner. TrainPace covers training paces, a periodized plan, course pacing, and fueling for free. It does not try to replace TrainingPeaks coach tools or training-load analytics.',
      },
      {
        question: 'What does TrainingPeaks do that TrainPace does not?',
        answer:
          'TrainingPeaks provides coach-athlete accounts, structured workout tracking, training-load metrics like TSS, CTL and ATL, the Performance Management Chart, and multi-sport support for triathletes.',
      },
      {
        question: 'Who should choose TrainPace instead?',
        answer:
          'Runners who coach themselves and want clear paces, a sensible plan, course insight, and a fueling strategy without paying for or learning a full analytics platform.',
      },
    ],
  },
  {
    id: generatePageId('pace', 'free-trainingpeaks-alternative'),
    slug: 'free-trainingpeaks-alternative',
    tool: 'pace',
    path: '/calculator/free-trainingpeaks-alternative',
    title: 'Free TrainingPeaks Alternative | TrainPace',
    description:
      'A free TrainingPeaks alternative for self-coached runners. TrainPace delivers VDOT paces, training plans, GPX course pacing, and race fueling at no cost.',
    h1: 'A Free TrainingPeaks Alternative',
    intro:
      'If TrainingPeaks feels like more platform than you need, TrainPace is a free alternative focused on the essentials: training paces, a plan, course pacing, and fueling for self-coached runners.',
    bullets: [
      'Free to use with no subscription',
      'VDOT-based training paces and race-time predictions',
      'Periodized training plan builder with calendar export',
      'GPX elevation analysis and hill-adjusted pacing',
      'AI race-day fuel planner',
    ],
    cta: { href: '/calculator', label: 'Open the Free Pace Calculator' },
    faq: [
      {
        question: 'Is there a free version of a TrainingPeaks-style tool?',
        answer:
          'TrainPace is free and covers the essentials a self-coached runner needs: paces, a plan, course analysis, and fueling. It is lighter than TrainingPeaks by design.',
      },
      {
        question: 'Can I export my plan to a calendar?',
        answer:
          'Yes. TrainPace training plans export to an .ics file you can add to Apple Calendar, Google Calendar, or Outlook.',
      },
      {
        question: 'Does TrainPace track training load like TrainingPeaks?',
        answer:
          'Not currently. TrainPace focuses on prescribing paces, plans, and fueling rather than computing TSS or a Performance Management Chart.',
      },
    ],
  },
  {
    id: generatePageId('pace', 'strava-vs-trainpace-for-training'),
    slug: 'strava-vs-trainpace-for-training',
    tool: 'pace',
    path: '/calculator/strava-vs-trainpace-for-training',
    title: 'Strava vs TrainPace for Training Plans | TrainPace',
    description:
      'Strava records your runs; TrainPace tells you what to run. Compare them for training paces, plans, and GPX course analysis, and use both together.',
    h1: 'Strava vs. TrainPace for Training',
    intro:
      'Strava is the best place to record and share your runs. TrainPace is where you decide what pace to run, what plan to follow, and how hard a course will be. They work best together.',
    bullets: [
      'Strava records activities and adds a social feed; TrainPace prescribes paces and plans',
      'TrainPace turns a recent race into VDOT training zones Strava does not calculate',
      'Upload your Strava GPX export to TrainPace for hill-adjusted course pacing',
      'TrainPace adds a periodized plan builder and an AI fuel planner',
      'Free to use with no subscription for the core tools',
    ],
    cta: { href: '/calculator', label: 'Get Your Training Paces' },
    faq: [
      {
        question: 'Is Strava good for training plans?',
        answer:
          'Strava is excellent for recording and sharing runs, but it does not prescribe training paces or build a periodized plan. TrainPace fills that gap with VDOT zones, a plan builder, and fueling.',
      },
      {
        question: 'Can I use Strava and TrainPace together?',
        answer:
          'Yes. Record your runs in Strava, export a race or route as a GPX file, and upload it to TrainPace to analyze elevation and get hill-adjusted pacing. Use your recent Strava race time to set training paces.',
      },
      {
        question: 'How do I get pace zones from a Strava run?',
        answer:
          'Take a recent race time from Strava and enter it in the TrainPace pace or VDOT calculator to get Easy, Tempo, Threshold, and Interval paces.',
      },
    ],
  },
];

// =============================================================================
// Race SEO Pages - Factory Function
// =============================================================================

function makeRacePage(
  raceName: string,
  slug: string,
  previewRouteKey?: string
): SeoPageConfig {
  return {
    id: generatePageId('race', slug),
    slug,
    tool: 'race',
    path: `/race/${slug}`,
    title: racePrepTitle(raceName),
    description: `${raceName} race prep: training paces for your goal time, a race-day fueling plan, and course elevation analysis. Free, no signup.`,
    h1: `${raceName} Race Prep`,
    intro:
      `Use TrainPace to plan a simple, repeatable strategy for ${raceName}: pacing targets, fueling basics, and course/elevation awareness.`,
    bullets: [
      'Pace calculator: training zones + race pace',
      'Fuel planner: carbs/hour + gel timing',
      'Elevation analysis: hills, grades, and difficulty',
    ],
    cta: { href: '/calculator', label: 'Start With Pacing' },
    previewRouteKey,
    howTo: {
      name: `How to prepare for ${raceName}`,
      description:
        `Plan pacing, fueling, and course strategy for ${raceName} using free calculators and GPX elevation analysis.`,
      steps: [
        {
          name: 'Pick a realistic goal time',
          text: 'Use a recent race result or time trial to set a starting point.',
        },
        {
          name: 'Set training paces',
          text: 'Calculate easy, tempo, threshold, and interval paces for your training block.',
        },
        {
          name: 'Build a fueling plan',
          text: 'Estimate carbs/hour and gel timing that you can practice in long runs.',
        },
        {
          name: 'Review course elevation',
          text: 'Upload a GPX to spot key climbs and decide where to adjust effort.',
        },
      ],
    },
  };
}

export const raceSeoPages: SeoPageConfig[] = [
  // Marathon majors + big-city marathons
  makeRacePage('Boston Marathon', 'boston-marathon', 'boston'),
  makeRacePage('New York City Marathon', 'nyc-marathon', 'nyc'),
  makeRacePage('Chicago Marathon', 'chicago-marathon', 'chicago'),
  makeRacePage('Berlin Marathon', 'berlin-marathon', 'berlin'),
  makeRacePage('London Marathon', 'london-marathon', 'london'),
  makeRacePage('Tokyo Marathon', 'tokyo-marathon', 'tokyo'),
  makeRacePage('Sydney Marathon', 'sydney-marathon', 'sydney'),
  makeRacePage('Paris Marathon', 'paris-marathon', 'paris'),
  makeRacePage('Amsterdam Marathon', 'amsterdam-marathon', 'amsterdam'),
  makeRacePage('Valencia Marathon', 'valencia-marathon', 'valencia'),
  makeRacePage('Barcelona Marathon', 'barcelona-marathon'),
  makeRacePage('Rome Marathon', 'rome-marathon'),
  makeRacePage('Vienna City Marathon', 'vienna-city-marathon'),
  makeRacePage('Prague Marathon', 'prague-marathon'),
  makeRacePage('Dublin Marathon', 'dublin-marathon'),
  makeRacePage('Edinburgh Marathon', 'edinburgh-marathon'),
  makeRacePage('Copenhagen Marathon', 'copenhagen-marathon'),
  makeRacePage('Stockholm Marathon', 'stockholm-marathon'),
  makeRacePage('Oslo Marathon', 'oslo-marathon', 'oslo'),
  makeRacePage('Helsinki Marathon', 'helsinki-marathon'),
  makeRacePage('Athens Marathon', 'athens-marathon'),
  makeRacePage('Istanbul Marathon', 'istanbul-marathon'),
  makeRacePage('Dubai Marathon', 'dubai-marathon'),
  makeRacePage('Seoul Marathon', 'seoul-marathon'),
  makeRacePage('Singapore Marathon', 'singapore-marathon'),
  makeRacePage('Shanghai Marathon', 'shanghai-marathon'),
  makeRacePage('Osaka Marathon', 'osaka-marathon'),
  makeRacePage('Nagoya Womens Marathon', 'nagoya-womens-marathon'),
  makeRacePage('Fukuoka Marathon', 'fukuoka-marathon'),
  makeRacePage('Honolulu Marathon', 'honolulu-marathon'),
  makeRacePage('Los Angeles Marathon', 'los-angeles-marathon'),
  makeRacePage('San Francisco Marathon', 'san-francisco-marathon'),
  makeRacePage('Seattle Marathon', 'seattle-marathon'),
  makeRacePage('Portland Marathon', 'portland-marathon'),
  makeRacePage('Houston Marathon', 'houston-marathon'),
  makeRacePage('Austin Marathon', 'austin-marathon'),
  makeRacePage('Miami Marathon', 'miami-marathon'),
  makeRacePage('Philadelphia Marathon', 'philadelphia-marathon'),
  makeRacePage('Marine Corps Marathon', 'marine-corps-marathon', 'marine-corps'),
  makeRacePage('Twin Cities Marathon', 'twin-cities-marathon'),
  makeRacePage('Detroit Free Press Marathon', 'detroit-marathon'),
  makeRacePage('Indianapolis Monumental Marathon', 'indianapolis-monumental-marathon'),
  makeRacePage('California International Marathon', 'california-international-marathon', 'california-international'),
  makeRacePage('Big Sur International Marathon', 'big-sur-marathon', 'big-sur'),
  makeRacePage('Grandmas Marathon', 'grandmas-marathon'),
  makeRacePage('St George Marathon', 'st-george-marathon'),
  makeRacePage('Reykjavik Marathon', 'reykjavik-marathon'),
  makeRacePage('Cape Town Marathon', 'cape-town-marathon'),
  makeRacePage('Johannesburg Marathon', 'johannesburg-marathon'),
  makeRacePage('Buenos Aires Marathon', 'buenos-aires-marathon'),
  makeRacePage('Rio de Janeiro Marathon', 'rio-marathon'),
  makeRacePage('Toronto Waterfront Marathon', 'toronto-waterfront-marathon'),
  makeRacePage('Vancouver Marathon', 'vancouver-marathon'),
  makeRacePage('Ottawa Marathon', 'ottawa-marathon'),
  makeRacePage('Montreal Marathon', 'montreal-marathon'),
  makeRacePage('Rotterdam Marathon', 'rotterdam-marathon', 'rotterdam'),
  makeRacePage('Manchester Marathon', 'manchester-marathon'),
  makeRacePage('Brighton Marathon', 'brighton-marathon'),
  makeRacePage('Geneva Marathon', 'geneva-marathon'),
  makeRacePage('Zurich Marathon', 'zurich-marathon'),
  makeRacePage('Venice Marathon', 'venice-marathon'),
  makeRacePage('Florence Marathon', 'florence-marathon'),
  makeRacePage('Naples Marathon', 'naples-marathon'),
  makeRacePage('Bruges Marathon', 'bruges-marathon'),
  makeRacePage('Rotterdam Half Marathon', 'rotterdam-half'),
  makeRacePage('New Orleans Marathon', 'new-orleans-marathon'),
  makeRacePage('Nashville Marathon', 'nashville-marathon'),
  makeRacePage('Phoenix Marathon', 'phoenix-marathon'),
  makeRacePage('Mesa Marathon', 'mesa-marathon'),
  makeRacePage('Tucson Marathon', 'tucson-marathon'),
  makeRacePage('Jacksonville Marathon', 'jacksonville-marathon'),
  makeRacePage('St Louis Marathon', 'st-louis-marathon'),
  makeRacePage('Kansas City Marathon', 'kansas-city-marathon'),
  makeRacePage('Cleveland Marathon', 'cleveland-marathon'),
  makeRacePage('Pittsburgh Marathon', 'pittsburgh-marathon'),
  makeRacePage('Richmond Marathon', 'richmond-marathon'),
  makeRacePage('Newport Marathon', 'newport-marathon'),
  makeRacePage('Salt Lake City Marathon', 'salt-lake-city-marathon'),
  makeRacePage('Denver Colfax Marathon', 'denver-colfax-marathon'),

  // Popular half marathons
  makeRacePage('NYC Half', 'nyc-half'),
  makeRacePage('Brooklyn Half', 'brooklyn-half'),
  makeRacePage('Houston Half Marathon', 'houston-half-marathon'),
  makeRacePage('Austin Half Marathon', 'austin-half-marathon'),
  makeRacePage('Philadelphia Half Marathon', 'philadelphia-half-marathon'),
  makeRacePage('Chicago Half Marathon', 'chicago-half-marathon'),
  makeRacePage('San Francisco Half Marathon', 'san-francisco-half-marathon'),
  // Same race as 'brooklyn-half': kept so the URL works, canonical to that page.
  {
    ...makeRacePage('RBC Brooklyn Half', 'rbc-brooklyn-half'),
    canonicalUrl: getSeoUrl('/race/brooklyn-half'),
  },
  makeRacePage('Rock n Roll Las Vegas Half', 'las-vegas-half'),
  makeRacePage('Rock n Roll Nashville Half', 'nashville-half'),
  makeRacePage('Rock n Roll San Diego Half', 'san-diego-half'),
  makeRacePage('DC Half Marathon', 'dc-half'),
  makeRacePage('Copenhagen Half Marathon', 'copenhagen-half'),
  makeRacePage('Barcelona Half Marathon', 'barcelona-half'),
  makeRacePage('Paris Half Marathon', 'paris-half'),
  makeRacePage('Berlin Half Marathon', 'berlin-half'),
  makeRacePage('Lisbon Half Marathon', 'lisbon-half'),
  makeRacePage('Edinburgh Half Marathon', 'edinburgh-half'),
  makeRacePage('Amsterdam Half Marathon', 'amsterdam-half'),
  makeRacePage('Valencia Half Marathon', 'valencia-half'),
  makeRacePage('Cairns Half Marathon', 'cairns-half'),
  makeRacePage('Pittsburgh Half Marathon', 'pittsburgh-half'),
  makeRacePage('Richmond Half Marathon', 'richmond-half'),
  makeRacePage('Cleveland Half Marathon', 'cleveland-half'),
  makeRacePage('San Jose Half Marathon', 'san-jose-half'),
  makeRacePage('San Antonio Half Marathon', 'san-antonio-half'),
  makeRacePage('New Orleans Half Marathon', 'new-orleans-half'),
  makeRacePage('Miami Half Marathon', 'miami-half'),

  // Common race distances + events
  makeRacePage('Local 5K', '5k'),
  makeRacePage('Local 10K', '10k'),
  makeRacePage('Half Marathon', 'half-marathon'),
  makeRacePage('Marathon', 'marathon'),
];

// =============================================================================
// Fuel SEO Pages
// =============================================================================

export const fuelSeoPages: SeoPageConfig[] = [
  {
    id: generatePageId('fuel', 'marathon-fueling-plan'),
    slug: 'marathon-fueling-plan',
    tool: 'fuel',
    path: '/fuel/marathon-fueling-plan',
    title: 'Marathon Fueling Plan Calculator - Gels, Carbs/Hour, Timing',
    description:
      'Build a marathon fueling plan in minutes. Calculate carbs per hour, total carbs, gels needed, and a simple timing schedule to avoid hitting the wall.',
    h1: 'Marathon Fueling Plan Calculator',
    intro:
      'Use your target finish time to estimate how many gels you need and when to take them, with realistic 60-90g/hr carb targets.',
    bullets: [
      'Carbs/hour target + total carbs',
      'Gel count estimate',
      'Simple race-day timing guidance',
    ],
    cta: { href: '/fuel', label: 'Open the Fuel Planner' },
    faq: [
      {
        question: 'How many carbs per hour for a marathon?',
        answer:
          'Most runners do well in the 60-90g/hour range, depending on gut training, intensity, and product tolerance.',
      },
      {
        question: 'When should I take my first gel?',
        answer:
          'Many runners start early (around 20-30 minutes) to stay ahead of energy needs, then follow a steady schedule.',
      },
    ],
    howTo: {
      name: 'How to build a marathon fueling plan',
      description:
        'Enter your marathon finish time and preferences to get a gel count estimate and carb targets.',
      steps: [
        { name: 'Enter finish time', text: 'Use your realistic goal time or recent marathon result.' },
        { name: 'Choose race type', text: 'Select Marathon to apply marathon-specific guidance.' },
        { name: 'Generate the plan', text: 'Get carbs/hour, total carbs, and gels needed.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'half-marathon-fueling-plan'),
    slug: 'half-marathon-fueling-plan',
    tool: 'fuel',
    path: '/fuel/half-marathon-fueling-plan',
    title: 'Half Marathon Fueling Plan - How Many Gels + Timing',
    description:
      'Half marathon fueling plan calculator. Estimate gels needed, carbs/hour targets, and a simple schedule based on your finish time and preferences.',
    h1: 'Half Marathon Fueling Plan Calculator',
    intro:
      'Fueling matters in the half marathon too. A small, consistent plan can keep effort steady and prevent late-race fade.',
    bullets: [
      'Gel estimate for 60-120 minutes',
      'Carb targets and simple schedule',
      'Adjusts for your finish time',
    ],
    cta: { href: '/fuel', label: 'Open the Fuel Planner' },
    faq: [
      {
        question: 'Do I need gels for a half marathon?',
        answer:
          'It depends on duration and intensity. Many runners benefit from 1-2 gels, especially if racing hard for 90+ minutes.',
      },
      {
        question: 'Can I fuel with sports drink only?',
        answer:
          'Sometimes. If your drink provides enough carbs and you can carry it, you may not need many gels.',
      },
    ],
    howTo: {
      name: 'How to plan half marathon fueling',
      description:
        'Use your goal time to estimate gels needed and a simple fueling schedule for race day.',
      steps: [
        { name: 'Select Half', text: 'Choose Half Marathon in the fuel planner.' },
        { name: 'Enter finish time', text: 'Use your goal time (or a recent race time).' },
        { name: 'Use the schedule', text: 'Follow the timing guidance and adjust based on what you practiced.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'how-many-gels-for-marathon'),
    slug: 'how-many-gels-for-marathon',
    tool: 'fuel',
    path: '/fuel/how-many-gels-for-marathon',
    title: 'How Many Gels for a Marathon? Calculator + Guide | TrainPace',
    description:
      'How many gels do you need for a marathon? Use your finish time and carb target to estimate gel count and build a simple fueling schedule.',
    h1: 'How Many Gels for a Marathon?',
    intro:
      'Gel count depends on race duration and carbs per gel. This page helps you estimate your total and turn it into a repeatable schedule.',
    bullets: [
      'Gel count estimate from finish time',
      'Carbs/hour and total carbs',
      'Pairs well with carb loading + hydration',
    ],
    cta: { href: '/fuel', label: 'Calculate Your Gel Count' },
    faq: [
      {
        question: 'How many gels is too many?',
        answer:
          'Too many is anything your gut can\'t tolerate. Practice in training and increase gradually; most issues come from going too high too soon.',
      },
      {
        question: 'How many grams of carbs are in a gel?',
        answer:
          'Most gels are ~20-30g carbs, but it varies by brand. Always check the label and plan around your actual products.',
      },
    ],
    howTo: {
      name: 'How to estimate marathon gel count',
      description:
        'Calculate gels needed by combining your finish time with a realistic carbs-per-hour target.',
      steps: [
        { name: 'Enter finish time', text: 'Input your marathon goal time.' },
        { name: 'Set carb target', text: 'Use a target like 60-90g/hr based on experience.' },
        { name: 'Translate to gels', text: 'Convert total carbs into gels based on your product labels.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'how-many-gels-for-half-marathon'),
    slug: 'how-many-gels-for-half-marathon',
    tool: 'fuel',
    path: '/fuel/how-many-gels-for-half-marathon',
    title: 'How Many Gels for a Half Marathon? Calculator | TrainPace',
    description:
      'Estimate how many gels you need for a half marathon. Use your finish time to get a carb target and a simple gel schedule.',
    h1: 'How Many Gels for a Half Marathon?',
    intro:
      'Most runners don\'t need a large gel load for a half, but 1-2 well-timed gels can make the last 5K feel much better.',
    bullets: [
      'Gel estimate for your goal time',
      'Timing guidance',
      'Works with drink + gel combos',
    ],
    cta: { href: '/fuel', label: 'Calculate Half Marathon Gels' },
    howTo: {
      name: 'How to estimate half marathon gel count',
      description:
        'Use your goal time and intensity to decide whether you need gels and how many.',
      steps: [
        { name: 'Enter goal time', text: 'Input your half marathon goal time.' },
        { name: 'Pick fueling approach', text: 'Decide gels-only or gels + sports drink.' },
        { name: 'Set timing', text: 'Use a steady schedule you practiced in training.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'carbs-per-hour-running'),
    slug: 'carbs-per-hour-running',
    tool: 'fuel',
    path: '/fuel/carbs-per-hour-running',
    title: 'Carbs Per Hour for Running - Marathon & Half Calculator',
    description:
      'Carbs per hour running calculator. Estimate a realistic carb target for marathon or half marathon fueling (60-90g/hr) based on your finish time.',
    h1: 'Carbs Per Hour for Running',
    intro:
      'Carbs/hour is the simplest "fueling dial" you can turn. The right target depends on duration, intensity, and gut training.',
    bullets: [
      '60-90g/hr targets (adjustable)',
      'Total carbs + gel estimate',
      'Practical, race-day friendly guidance',
    ],
    cta: { href: '/fuel', label: 'Calculate Carbs/Hour' },
    faq: [
      {
        question: 'Is 90g/hr too much?',
        answer:
          'For some runners, yes. For others (with gut training and proper products), it\'s very doable. Start lower and practice.',
      },
      {
        question: 'Does body weight change carb needs?',
        answer:
          'Weight matters less than duration and intensity for carbs/hour. Tolerance and practice matter most.',
      },
    ],
    howTo: {
      name: 'How to choose carbs per hour for a race',
      description:
        'Estimate a carbs-per-hour target and convert it into gels and timing.',
      steps: [
        { name: 'Choose race duration', text: 'Longer races typically benefit from more consistent fueling.' },
        { name: 'Pick a target range', text: 'Start with 60g/hr and progress toward 90g/hr if tolerated.' },
        { name: 'Practice in training', text: 'Use long runs to train your gut and confirm products.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'marathon-nutrition-timing'),
    slug: 'marathon-nutrition-timing',
    tool: 'fuel',
    path: '/fuel/marathon-nutrition-timing',
    title: 'Marathon Nutrition Timing - When to Take Gels | TrainPace',
    description:
      'Marathon nutrition timing guide. Build a simple gel schedule (when to take each gel) based on your finish time and carb target.',
    h1: 'Marathon Nutrition Timing (Gel Schedule)',
    intro:
      'Even a great gel total can fail if timing is chaotic. A simple, repeatable schedule keeps energy stable through the final hour.',
    bullets: [
      'Start-early timing strategy',
      'Spacing you can remember',
      'Pairs with aid stations and water',
    ],
    cta: { href: '/fuel', label: 'Build Your Gel Schedule' },
    howTo: {
      name: 'How to time gels in a marathon',
      description:
        'Create a simple schedule so you take carbs consistently and avoid late-race bonks.',
      steps: [
        { name: 'Pick first gel time', text: 'Many runners take the first gel around 20-30 minutes.' },
        { name: 'Set an interval', text: 'Take a gel every ~25-35 minutes depending on target carbs/hour.' },
        { name: 'Pair with water', text: 'Take gels with water at aid stations when possible.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'avoid-hitting-the-wall'),
    slug: 'avoid-hitting-the-wall',
    tool: 'fuel',
    path: '/fuel/avoid-hitting-the-wall',
    title: 'Avoid Hitting the Wall in a Marathon - Fuel Plan | TrainPace',
    description:
      'Avoid hitting the wall with a simple marathon fuel plan. Estimate carbs/hour, gels needed, and a timing schedule you can execute on race day.',
    h1: 'Avoid Hitting the Wall (Marathon Fuel Plan)',
    intro:
      'The "wall" is usually a mix of going out too fast and running out of carbs. A steady pacing plan plus consistent carbs is your best defense.',
    bullets: [
      'Carb targets and gel plan',
      'Simple schedule you can follow',
      'Works with your goal finish time',
    ],
    cta: { href: '/fuel', label: 'Make a Fuel Plan' },
    faq: [
      {
        question: 'Is the wall only about fueling?',
        answer:
          'No. Pacing and conditioning matter a lot. But fueling is the most controllable lever on race day.',
      },
    ],
    howTo: {
      name: 'How to reduce your risk of bonking',
      description:
        'Create a pacing + fueling plan that keeps effort controlled and carbs consistent.',
      steps: [
        { name: 'Choose a realistic goal', text: 'Pick a goal pace you can sustain without early surges.' },
        { name: 'Fuel consistently', text: 'Set a carbs/hour target and stick to a schedule.' },
        { name: 'Practice', text: 'Rehearse gels and pacing in long runs before race day.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'carb-loading-for-marathon'),
    slug: 'carb-loading-for-marathon',
    tool: 'fuel',
    path: '/fuel/carb-loading-for-marathon',
    title: 'Carb Loading for a Marathon - Simple Plan + Calculator',
    description:
      'Carb loading for a marathon made simple. Estimate race-day carb needs with the fuel planner, then practice a basic carb-loading approach.',
    h1: 'Carb Loading for a Marathon',
    intro:
      'Carb loading isn\'t magic, but it helps. The key is pairing a steady carb plan with practiced race-day fueling.',
    bullets: [
      'Simple, practical approach',
      'Pairs with race-day gels',
      'Works for most runners',
    ],
    cta: { href: '/fuel', label: 'Build a Fuel Plan' },
  },
  {
    id: generatePageId('fuel', 'marathon-hydration-plan'),
    slug: 'marathon-hydration-plan',
    tool: 'fuel',
    path: '/fuel/marathon-hydration-plan',
    title: 'Marathon Hydration Plan - Water, Electrolytes, and Gels',
    description:
      'Marathon hydration plan basics. Pair gels with water, use aid stations strategically, and keep hydration simple to support carb intake.',
    h1: 'Marathon Hydration Plan',
    intro:
      'Hydration and fueling work together. A simple plan: take carbs consistently and pair gels with water when possible.',
    bullets: [
      'Pair gels with water',
      'Use aid stations intentionally',
      'Keep it simple and repeatable',
    ],
    cta: { href: '/fuel', label: 'Calculate Gels + Carbs' },
  },
  {
    id: generatePageId('fuel', 'fueling-for-hilly-marathon'),
    slug: 'fueling-for-hilly-marathon',
    tool: 'fuel',
    path: '/fuel/fueling-for-hilly-marathon',
    title: 'Fueling for a Hilly Marathon - Carbs/Hour + Timing',
    description:
      'Fueling for a hilly marathon. Keep carbs consistent even when pace varies with climbs. Build a gel schedule based on time, not miles.',
    h1: 'Fueling for a Hilly Marathon',
    intro:
      'On hilly courses, pace changes but time keeps ticking. A time-based fueling schedule is easier to execute.',
    bullets: [
      'Fuel by time, not miles',
      'Avoid skipping gels on climbs',
      'Practice on hilly long runs',
    ],
    cta: { href: '/fuel', label: 'Build a Time-Based Gel Schedule' },
  },
  {
    id: generatePageId('fuel', 'gel-timing-every-30-minutes'),
    slug: 'gel-timing-every-30-minutes',
    tool: 'fuel',
    path: '/fuel/gel-timing-every-30-minutes',
    title: 'Gel Timing Every 30 Minutes - Does It Work? | TrainPace',
    description:
      'Gel timing every 30 minutes is a simple race-day rule. Use the fuel planner to check if it matches your carb target and race duration.',
    h1: 'Gel Timing Every 30 Minutes',
    intro:
      'A consistent schedule is better than improvising. Use a 25-35 minute interval depending on carb target and gel size.',
    bullets: [
      'Simple interval-based schedule',
      'Adjust for gel carb content',
      'Pair with water',
    ],
    cta: { href: '/fuel', label: 'Check Your Gel Schedule' },
  },
  {
    id: generatePageId('fuel', 'half-marathon-fueling-calculator'),
    slug: 'half-marathon-fueling-calculator',
    tool: 'fuel',
    path: '/fuel/half-marathon-fueling-calculator',
    title: 'Half Marathon Fueling Calculator | TrainPace',
    description:
      'Half marathon fueling calculator. Enter your goal time to calculate carbs per hour, total carbs, and exactly how many gels you need on race day.',
    h1: 'Half Marathon Fueling Calculator',
    intro:
      'Enter your half marathon goal time and get your exact fueling numbers — carbs per hour, total carbs, and gel count. No guesswork, just the math.',
    bullets: [
      'Personalized carbs/hour from your goal time',
      'Exact gel count for your half marathon',
      'Works for any finish time from 75 min to 3+ hours',
    ],
    cta: { href: '/fuel', label: 'Calculate Your Fuel Needs' },
    faq: [
      {
        question: 'How accurate is a half marathon fueling calculator?',
        answer:
          'It gives you a solid starting point based on proven 60-90g/hr guidelines. Fine-tune by practicing in training — every gut is different.',
      },
      {
        question: 'Do faster half marathons need different fueling?',
        answer:
          'Faster efforts burn through glycogen quicker, but the window is shorter. A 75-minute half needs fewer total carbs than a 2.5-hour half, even if the rate is similar.',
      },
    ],
    howTo: {
      name: 'How to calculate half marathon fueling',
      description:
        'Use your goal finish time to get personalized carb and gel numbers for race day.',
      steps: [
        { name: 'Enter your goal time', text: 'Input your half marathon target finish time.' },
        { name: 'Review your numbers', text: 'Get carbs/hour, total carbs, and gel count instantly.' },
        { name: 'Build your schedule', text: 'Turn the numbers into a simple timing plan you can execute.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'marathon-fueling-calculator'),
    slug: 'marathon-fueling-calculator',
    tool: 'fuel',
    path: '/fuel/marathon-fueling-calculator',
    title: 'Marathon Fueling Calculator - Carbs & Gels | TrainPace',
    description:
      'Marathon fuel calculator. Enter your finish time to calculate carbs per hour, total carbs needed, and how many gels to carry on race day.',
    h1: 'Marathon Fueling Calculator',
    intro:
      'Calculate your marathon fuel needs in seconds. Enter your finish time to get carbs per hour, total carbs, and gel count — personalized to your race.',
    bullets: [
      'Personalized carbs/hour calculation',
      'Total gel count based on your finish time',
      'Works for any marathon goal from 2:30 to 6+ hours',
    ],
    cta: { href: '/fuel', label: 'Calculate Marathon Fuel' },
    faq: [
      {
        question: 'What is the difference between a fuel plan and a fuel calculator?',
        answer:
          'A calculator gives you the numbers (carbs/hour, gel count). A plan adds timing and scheduling on top. This tool does both — start with the math, then build your schedule.',
      },
      {
        question: 'How many carbs do I need for a 4-hour marathon?',
        answer:
          'At 60g/hour, that is 240g total (about 8-10 standard gels). At 90g/hour, that is 360g total. Most runners land somewhere in between based on gut training.',
      },
    ],
    howTo: {
      name: 'How to calculate marathon fuel needs',
      description:
        'Enter your marathon finish time and get personalized carb and gel numbers.',
      steps: [
        { name: 'Enter finish time', text: 'Use your realistic marathon goal time or a recent race result.' },
        { name: 'Get your numbers', text: 'See carbs/hour, total carbs, and gel count calculated instantly.' },
        { name: 'Plan your carry strategy', text: 'Decide how many gels to carry vs pick up at aid stations.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'maurten-fuel-planner'),
    slug: 'maurten-fuel-planner',
    tool: 'fuel',
    path: '/fuel/maurten-fuel-planner',
    title: 'Maurten Fuel Planner - Gel 100 & 160 Calculator | TrainPace',
    description:
      'Maurten race fuel planner. Calculate how many Gel 100 or Gel 160 packs you need for your marathon or half marathon based on your finish time.',
    h1: 'Maurten Fuel Planner',
    intro:
      'Plan your race fueling with Maurten products. Calculate how many Gel 100s (25g carbs) or Gel 160s (40g carbs) you need based on your finish time and carb target.',
    bullets: [
      'Gel 100 (25g) vs Gel 160 (40g) count',
      'Pairs with Maurten Drink Mix 160 or 320',
      'Carry strategy for marathon race day',
    ],
    cta: { href: '/fuel', label: 'Plan Your Maurten Fueling' },
    faq: [
      {
        question: 'How many Maurten gels do I need for a marathon?',
        answer:
          'It depends on your carb target and which gel you use. At 60g/hour over 4 hours: about 10 Gel 100s or 6 Gel 160s. Mix and match with Drink Mix to reduce what you carry.',
      },
      {
        question: 'Should I use Maurten Gel 100 or Gel 160?',
        answer:
          'Gel 160 delivers more carbs per packet (40g vs 25g), so you carry fewer. Gel 100 is easier to dose in smaller amounts. Many runners use Gel 160 for simplicity.',
      },
    ],
    howTo: {
      name: 'How to plan race fueling with Maurten',
      description:
        'Calculate your Maurten gel count based on race distance and carb target.',
      steps: [
        { name: 'Enter your race details', text: 'Choose your distance and enter your goal finish time.' },
        { name: 'Set your carb target', text: 'Pick a carbs/hour target (60-90g recommended).' },
        { name: 'Choose your Maurten products', text: 'Convert total carbs into Gel 100, Gel 160, or a mix with Drink Mix.' },
      ],
    },
  },
  {
    id: generatePageId('fuel', 'carbs-per-hour-running-calculator'),
    slug: 'carbs-per-hour-running-calculator',
    tool: 'fuel',
    path: '/fuel/carbs-per-hour-running-calculator',
    title: 'Carbs Per Hour Running Calculator | TrainPace',
    description:
      'Carbs per hour running calculator. Enter your race distance and finish time to get a personalized carb target and convert it into gels and timing.',
    h1: 'Carbs Per Hour Running Calculator',
    intro:
      'Enter your race distance and goal time to calculate your ideal carbs-per-hour target. Get a specific number you can train with and execute on race day.',
    bullets: [
      'Personalized carbs/hour from your race data',
      'Works for half marathon through ultra distances',
      'Converts your target into gels and a schedule',
    ],
    cta: { href: '/fuel', label: 'Calculate Your Carbs/Hour' },
    faq: [
      {
        question: 'How do I calculate carbs per hour for running?',
        answer:
          'Divide your total carb target by race duration in hours. For example, 240g over 4 hours = 60g/hour. This calculator does the math for you from your finish time.',
      },
      {
        question: 'Is 60g per hour enough for a marathon?',
        answer:
          '60g/hour is a good starting point and works well for many runners. Some benefit from pushing toward 80-90g/hour with gut training and the right products.',
      },
    ],
    howTo: {
      name: 'How to calculate your carbs per hour for running',
      description:
        'Get a personalized carbs-per-hour number based on your race distance and goal time.',
      steps: [
        { name: 'Choose your distance', text: 'Select your race distance (half marathon, marathon, or custom).' },
        { name: 'Enter your goal time', text: 'Input the finish time you are training for.' },
        { name: 'Get your number', text: 'See your carbs/hour target, total carbs, and how many gels that translates to.' },
      ],
    },
  },
];

// =============================================================================
// Elevation Guide SEO Pages
// =============================================================================

export const elevationGuideSeoPages: SeoPageConfig[] = [
  {
    id: generatePageId('elevation', 'gpx-elevation-profile-analyzer'),
    slug: 'gpx-elevation-profile-analyzer',
    tool: 'elevation',
    path: '/elevationfinder/guides/gpx-elevation-profile-analyzer',
    title: 'GPX Elevation Profile Analyzer - Free Route Viewer',
    description:
      'GPX elevation profile analyzer. Upload a GPX file to view elevation gain/loss, grade, and climb difficulty with an interactive map.',
    h1: 'GPX Elevation Profile Analyzer',
    intro:
      'If you have a GPX file from Strava, Garmin, COROS, or your watch, you can visualize elevation gain and gradients in seconds.',
    bullets: [
      'Interactive elevation profile and map',
      'Total gain/loss and grade breakdown',
      'Useful for race course and long-run planning',
    ],
    cta: { href: '/elevationfinder', label: 'Open ElevationFinder' },
    howTo: {
      name: 'How to analyze a GPX elevation profile',
      description:
        'Upload a GPX route and review elevation gain, grades, and difficult sections.',
      steps: [
        { name: 'Export GPX', text: 'Download your GPX from Strava, Garmin Connect, or your device.' },
        { name: 'Upload file', text: 'Drop the GPX into ElevationFinder.' },
        { name: 'Review climbs', text: 'Use the profile and segment analysis to spot key hills.' },
      ],
    },
  },
  {
    id: generatePageId('elevation', 'elevation-gain-calculator'),
    slug: 'elevation-gain-calculator',
    tool: 'elevation',
    path: '/elevationfinder/guides/elevation-gain-calculator',
    title: 'Elevation Gain Calculator (From GPX) - Running Routes',
    description:
      'Elevation gain calculator for running routes. Upload a GPX file to calculate total ascent/descent and see where the climbs happen.',
    h1: 'Elevation Gain Calculator (From GPX)',
    intro:
      'Total elevation gain tells you how demanding a route is, but where it happens matters just as much. Use a profile to plan pacing.',
    bullets: [
      'Total ascent and descent',
      'Visual profile (where climbs are)',
      'Grade breakdown by segment',
    ],
    cta: { href: '/elevationfinder', label: 'Calculate Elevation Gain' },
  },
  {
    id: generatePageId('elevation', 'how-to-read-elevation-profile'),
    slug: 'how-to-read-elevation-profile',
    tool: 'elevation',
    path: '/elevationfinder/guides/how-to-read-elevation-profile',
    title: 'How to Read an Elevation Profile (Running) | TrainPace',
    description:
      'Learn how to read a running elevation profile: grade %, climbs, descents, and where to adjust effort. Includes a free GPX viewer.',
    h1: 'How to Read an Elevation Profile',
    intro:
      'Elevation profiles look simple, but they\'re easy to misread. Focus on grade, climb length, and where the hardest sections land in the route.',
    bullets: [
      'What grade % actually means',
      'Spotting key climbs and descents',
      'How to adjust effort and pacing',
    ],
    cta: { href: '/elevationfinder', label: 'View a GPX Elevation Profile' },
    faq: [
      {
        question: 'What is a "hilly" course?',
        answer:
          'It depends on distance, but look at total climb and sustained grades. A few long climbs can be harder than many small rollers.',
      },
      {
        question: 'Why does a course feel harder than its total elevation gain?',
        answer:
          'Grade and placement matter. A steep climb late in the race can be more damaging than the same climb early.',
      },
    ],
  },
  {
    id: generatePageId('elevation', 'route-difficulty-calculator'),
    slug: 'route-difficulty-calculator',
    tool: 'elevation',
    path: '/elevationfinder/guides/route-difficulty-calculator',
    title: 'Route Difficulty Calculator - Hills, Grades, and Climb Stats',
    description:
      'Route difficulty calculator. Upload a GPX to break down grade, climbs, and hard segments so you can plan pacing for hilly courses.',
    h1: 'Route Difficulty Calculator',
    intro:
      'Difficulty is more than distance. Hills change effort, pacing, and fueling. Use grade breakdowns to plan where to stay conservative.',
    bullets: [
      'Grade thresholds and segment breakdown',
      'Hardest climbs at a glance',
      'Better pacing strategy for race day',
    ],
    cta: { href: '/elevationfinder', label: 'Analyze Route Difficulty' },
  },
  {
    id: generatePageId('elevation', 'strava-gpx-analyzer'),
    slug: 'strava-gpx-analyzer',
    tool: 'elevation',
    path: '/elevationfinder/guides/strava-gpx-analyzer',
    title: 'Strava GPX Analyzer - Elevation Profile + Route Insights',
    description:
      'Strava GPX analyzer. Export your Strava route as GPX and upload to view elevation profile, total gain, and grade breakdown.',
    h1: 'Strava GPX Analyzer',
    intro:
      'TrainPace works with GPX exports from Strava. Export your route, then upload to get elevation gain and segment-by-segment hill insights.',
    bullets: [
      'Works with Strava GPX exports',
      'Elevation profile + map',
      'Grade and climb breakdown',
    ],
    cta: { href: '/elevationfinder', label: 'Analyze a Strava GPX' },
  },
  {
    id: generatePageId('elevation', 'hilly-course-pacing'),
    slug: 'hilly-course-pacing',
    tool: 'elevation',
    path: '/elevationfinder/guides/hilly-course-pacing',
    title: 'Hilly Course Pacing Strategy - Use Elevation to Plan Effort',
    description:
      'Hilly course pacing strategy. Learn how to use elevation profiles and grade breakdowns to adjust effort on climbs and run smart on descents.',
    h1: 'Hilly Course Pacing Strategy',
    intro:
      'On hilly routes, try to keep effort steady and let pace vary. Your goal is to avoid redlining on climbs and wasting energy on descents.',
    bullets: [
      'Plan effort, not just pace',
      'Find key climbs before race day',
      'Avoid blowing up late',
    ],
    cta: { href: '/elevationfinder', label: 'Analyze a Hilly Route' },
  },
  {
    id: generatePageId('elevation', 'marathon-course-elevation'),
    slug: 'marathon-course-elevation',
    tool: 'elevation',
    path: '/elevationfinder/guides/marathon-course-elevation',
    title: 'Marathon Course Elevation - Analyze Any Course with GPX',
    description:
      'Analyze marathon course elevation with a GPX file. View elevation profile, total climb, grade %, and identify the key hills that affect pacing.',
    h1: 'Marathon Course Elevation Analysis',
    intro:
      'Course elevation should inform pacing and fueling. Upload a GPX to find the climbs that will matter most on race day.',
    bullets: [
      'Total climb and grade %',
      'Find the hardest sections',
      'Better pacing + fueling planning',
    ],
    cta: { href: '/elevationfinder', label: 'Upload a Marathon GPX' },
  },
  {
    id: generatePageId('elevation', 'grade-percentage-calculator'),
    slug: 'grade-percentage-calculator',
    tool: 'elevation',
    path: '/elevationfinder/guides/grade-percentage-calculator',
    title: 'Grade Percentage Calculator - Running Hills Explained',
    description:
      'Grade percentage calculator for running. Learn what grade % means, how to spot steep climbs, and why grade matters more than total elevation gain.',
    h1: 'Grade Percentage Calculator (Running)',
    intro:
      'Grade is the most useful way to describe how steep a hill feels. Use grade % and climb length to plan pacing and effort.',
    bullets: [
      'What grade % means',
      'Why 3% vs 8% feels wildly different',
      'Use grade + length to plan effort',
    ],
    cta: { href: '/elevationfinder', label: 'Analyze a Route' },
  },
  {
    id: generatePageId('elevation', 'garmin-gpx-analyzer'),
    slug: 'garmin-gpx-analyzer',
    tool: 'elevation',
    path: '/elevationfinder/guides/garmin-gpx-analyzer',
    title: 'Garmin GPX Analyzer - Elevation Profile and Climb Stats',
    description:
      'Garmin GPX analyzer. Export a GPX from Garmin Connect and upload it to view elevation profile, total gain, grade %, and tough segments.',
    h1: 'Garmin GPX Analyzer',
    intro:
      'If you track runs with Garmin, export your route as GPX and use ElevationFinder to spot climbs and pacing risk areas.',
    bullets: [
      'Works with Garmin Connect GPX',
      'Elevation profile + grade breakdown',
      'Find hardest climbs fast',
    ],
    cta: { href: '/elevationfinder', label: 'Upload Garmin GPX' },
  },
  {
    id: generatePageId('elevation', 'coros-gpx-analyzer'),
    slug: 'coros-gpx-analyzer',
    tool: 'elevation',
    path: '/elevationfinder/guides/coros-gpx-analyzer',
    title: 'COROS GPX Analyzer - Elevation Profile and Grade Breakdown',
    description:
      'COROS GPX analyzer. Upload a GPX from COROS to see elevation gain, loss, grade %, and route difficulty on an interactive map.',
    h1: 'COROS GPX Analyzer',
    intro:
      'Export GPX from COROS and analyze elevation/grades so you know where the course gets hard.',
    bullets: [
      'Works with COROS GPX',
      'Elevation gain/loss',
      'Grade-based difficulty',
    ],
    cta: { href: '/elevationfinder', label: 'Upload COROS GPX' },
  },
  {
    id: generatePageId('elevation', 'trail-running-elevation'),
    slug: 'trail-running-elevation',
    tool: 'elevation',
    path: '/elevationfinder/guides/trail-running-elevation',
    title: 'Trail Running Elevation - Climbs and Descents from GPX',
    description:
      'Trail running elevation analysis. Upload a GPX to see climbs, descents, grades, and where the toughest sections land on the route.',
    h1: 'Trail Running Elevation Analysis',
    intro:
      'On trails, pacing swings more with terrain. Use grade and climb placement to plan effort and fueling.',
    bullets: [
      'Climb placement and grade',
      'Better effort planning',
      'Useful for long trail runs',
    ],
    cta: { href: '/elevationfinder', label: 'Analyze a Trail GPX' },
  },
  {
    id: generatePageId('elevation', 'hill-repeats-planning'),
    slug: 'hill-repeats-planning',
    tool: 'elevation',
    path: '/elevationfinder/guides/hill-repeats-planning',
    title: 'Hill Repeats Planning - Find the Right Hill (Grade + Length)',
    description:
      'Plan hill repeats by choosing the right hill. Use GPX analysis to identify grade %, climb length, and repeat-friendly segments.',
    h1: 'Hill Repeats Planning',
    intro:
      'The "right" hill depends on your workout: short steep power, longer steady strength, or controlled downhill practice.',
    bullets: [
      'Find repeatable climbs',
      'Use grade % and climb length',
      'Plan safer downhill segments',
    ],
    cta: { href: '/elevationfinder', label: 'Find a Hill in Your GPX' },
  },
];

// =============================================================================
// Lookup Maps
// =============================================================================

export const calculatorSeoPageMap = new Map(
  calculatorSeoPages.map((p) => [p.slug, p])
);

/** Practical guides linked from every calculator landing page. */
export const paceGuideLinks = [
  'recovery-run-pace',
  '200m-interval-pace',
  '400m-interval-pace',
  '800m-interval-pace',
  '1k-interval-pace',
  'negative-split-marathon',
].map((slug) => {
  const page = calculatorSeoPageMap.get(slug)!;
  return { href: page.path, label: page.h1 };
});

/** Calculators people search for by name, linked from the home, plan, and calculator pages. */
export const calculatorLinks = [
  'marathon-pace-calculator',
  'tempo-pace-calculator',
  'threshold-pace-calculator',
].map((slug) => {
  const page = calculatorSeoPageMap.get(slug)!;
  return { href: page.path, label: page.h1 };
});
export const fuelSeoPageMap = new Map(fuelSeoPages.map((p) => [p.slug, p]));
export const elevationGuideSeoPageMap = new Map(
  elevationGuideSeoPages.map((p) => [p.slug, p])
);
export const raceSeoPageMap = new Map(raceSeoPages.map((p) => [p.slug, p]));

// =============================================================================
// Competitor comparison pages (for internal linking)
// =============================================================================

/**
 * Slugs of the competitor-comparison landing pages, in display order.
 * Used to build cross-links between them and a "Compare" section on the
 * homepage so the pages are not orphaned.
 */
export const comparisonSeoSlugs = [
  'trainpace-vs-runna',
  'free-runna-alternative',
  'trainpace-vs-trainingpeaks',
  'free-trainingpeaks-alternative',
  'strava-vs-trainpace-for-training',
] as const;

export interface ComparisonLink {
  slug: string;
  path: string;
  /** Short label for links/nav, e.g. "TrainPace vs Runna". */
  label: string;
}

/** Resolved comparison pages as lightweight link objects. */
export const comparisonLinks: ComparisonLink[] = comparisonSeoSlugs
  .map((slug) => calculatorSeoPageMap.get(slug))
  .filter((p): p is SeoPageConfig => Boolean(p))
  .map((p) => ({ slug: p.slug, path: p.path, label: p.h1 }));

// =============================================================================
// Combined Exports
// =============================================================================

/**
 * Get all SEO page paths for prerendering
 */
export function getAllSeoPaths(): string[] {
  return [
    ...calculatorSeoPages.map((p) => p.path),
    ...fuelSeoPages.map((p) => p.path),
    ...elevationGuideSeoPages.map((p) => p.path),
    ...raceSeoPages.map((p) => p.path),
    ...planSeoPages.map((p) => p.path),
  ];
}

// ============================================================================
// Training Plan SEO Pages
// ============================================================================

export const planSeoPages: SeoPageConfig[] = [
  {
    id: generatePageId('plan', 'marathon-training-plan'),
    slug: 'marathon-training-plan',
    tool: 'plan',
    path: '/plan/marathon-training-plan',
    title: 'Free Marathon Training Plan Generator | TrainPace',
    description: 'Generate a free personalized marathon training plan. 16–20 week periodized schedule with easy, tempo, interval, and long run paces. Export to Google Calendar.',
    h1: 'Free Marathon Training Plan',
    intro: 'Build a personalized marathon training plan in seconds. Based on your current fitness level and training paces, get a complete 16–20 week periodized schedule: 16 weeks for beginners, 18 for intermediate runners, 20 for advanced.',
    bullets: [
      '16–20 week marathon-specific periodization',
      'Daily workouts with exact pace zones (easy, tempo, interval, long)',
      'Export to Google Calendar or Apple Calendar',
      'Based on Jack Daniels\' VDOT methodology',
    ],
    cta: { href: '/plan', label: 'Build My Marathon Plan' },
    faq: [
      { question: 'How long should a marathon training plan be?', answer: 'The TrainPace builder makes 16 weeks for beginners, 18 for intermediate runners, and 20 for advanced runners; a closer race date shortens the plan to fit. After a 2-week taper and race week, about 40% of the remaining weeks are base building, 30% development, and the rest sharpening.' },
      { question: 'What paces should I train at for a marathon?', answer: 'Your training paces depend on your current fitness level. Use a recent race result in the VDOT Calculator to get exact paces for easy runs, marathon pace, tempo, and interval sessions. Easy runs are usually a minute or more per kilometer slower than marathon pace.' },
      { question: 'How many days per week should I train for a marathon?', answer: 'Four or five days suits most runners. You choose the days in the builder: every week has a long run and easy runs, tempo runs start in the development phase, and intervals are added in the sharpening phase.' },
      { question: 'When should I start tapering for a marathon?', answer: 'In the TrainPace plans the taper is the 2 weeks before race week. Weekly volume drops to about 60% of your highest week, then about 40%, and race week is only a few short runs before the race. Short tempo work continues so you stay sharp.' },
    ],
    howTo: {
      name: 'How to Build a Marathon Training Plan',
      description: 'Generate a personalized marathon training plan using VDOT-based periodization',
      steps: [
        { name: 'Select Marathon', text: 'Choose Marathon as your goal race distance' },
        { name: 'Set your race date', text: 'Enter when your race is to calculate the plan length' },
        { name: 'Choose training days', text: 'Select which days of the week you can train' },
        { name: 'Enter fitness level', text: 'Choose Beginner, Intermediate, or Advanced to set plan length and volume' },
        { name: 'Generate your plan', text: 'Get a complete week-by-week training schedule with daily workouts' },
      ],
    },
    relatedPageIds: ['plan:half-marathon-training-plan', 'plan:marathon-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', 'half-marathon-training-plan'),
    slug: 'half-marathon-training-plan',
    tool: 'plan',
    path: '/plan/half-marathon-training-plan',
    title: 'Free Half Marathon Training Plan Generator | TrainPace',
    description: 'Generate a free personalized half marathon training plan. 12–16 week periodized schedule with exact training paces. Export to Google Calendar.',
    h1: 'Free Half Marathon Training Plan',
    intro: 'Build a complete half marathon training plan tailored to your fitness level. 12–16 weeks of structured training with exact paces for every run.',
    bullets: [
      '12–16 week half marathon periodization',
      'Paces calibrated to your current fitness (easy, tempo, interval)',
      'Weekly structure with rest days built in',
      'Export to Google or Apple Calendar',
    ],
    cta: { href: '/plan', label: 'Build My Half Marathon Plan' },
    faq: [
      { question: 'How long is a half marathon training plan?', answer: 'The TrainPace builder makes 12 weeks for beginners, 14 for intermediate runners, and 16 for advanced runners. Higher levels get longer plans because they build to higher volume. A closer race date shortens the plan to fit. To get 16 weeks at any level, use the 16-week half marathon plan page.' },
      { question: 'What is a good half marathon time for a beginner?', answer: 'A realistic half marathon time for a first-timer is 2:00–2:30. With a 12–16 week training plan, beginners often target a sub-2:30 finish. Using the VDOT Calculator with a recent 5K or 10K time gives you an accurate half marathon prediction and appropriate training paces.' },
      { question: 'How many kilometers per week should I run for a half marathon?', answer: 'In the TrainPace builder, with 4 running days, beginners start near 27 km a week and peak near 46 km; intermediate runners go from about 40 to 62 km; advanced runners from about 53 to 82 km. More running days add volume. Every 4th week is a lighter recovery week.' },
    ],
    howTo: {
      name: 'How to Build a Half Marathon Training Plan',
      description: 'Generate a personalized half marathon training plan',
      steps: [
        { name: 'Select Half Marathon', text: 'Choose Half Marathon as your goal race distance' },
        { name: 'Enter your race date', text: 'Set when your half marathon is' },
        { name: 'Choose training days', text: 'Select your available training days per week' },
        { name: 'Generate plan', text: 'Get a complete 12–16 week schedule with daily workouts and paces' },
      ],
    },
    relatedPageIds: ['plan:16-week-half-marathon-training-plan', 'plan:marathon-training-plan', 'plan:10k-training-plan'],
  },
  {
    id: generatePageId('plan', '10k-training-plan'),
    slug: '10k-training-plan',
    tool: 'plan',
    path: '/plan/10k-training-plan',
    title: 'Free 10K Training Plan Generator | TrainPace',
    description: 'Generate a free personalized 10K training plan. 10–14 week periodized schedule with exact paces for easy, tempo, and interval runs. Export to calendar.',
    h1: 'Free 10K Training Plan',
    intro: 'A 10K training plan should balance aerobic base work with enough speed to hold your goal pace for 40–70 minutes. Build yours in seconds.',
    bullets: [
      '10–14 week 10K-specific training schedule',
      'Mix of easy runs, tempo sessions, and intervals',
      'Paces calculated from your recent race time',
      'Export to Google or Apple Calendar',
    ],
    cta: { href: '/plan', label: 'Build My 10K Plan' },
    faq: [
      { question: 'How long should a 10K training plan be?', answer: 'The TrainPace builder makes 10 weeks for beginners, 12 for intermediate runners, and 14 for advanced runners, who build to higher volume. A closer race date shortens the plan to fit.' },
      { question: 'What is a good 10K time?', answer: 'The average 10K finish time for recreational runners is around 55–65 minutes. A sub-60 minute 10K (6:00/km pace) is a common first goal. Elite runners finish under 30 minutes. Use the VDOT Calculator to get a realistic target based on your current fitness.' },
      { question: 'How often should I run when training for a 10K?', answer: 'Most 10K plans recommend 4 days per week: one long run, one tempo run, one interval session, and one easy recovery run. This provides enough stimulus to improve while allowing adequate recovery.' },
    ],
    howTo: {
      name: 'How to Build a 10K Training Plan',
      description: 'Generate a personalized 10K training plan',
      steps: [
        { name: 'Select 10K', text: 'Choose 10K as your goal race distance' },
        { name: 'Set your race date', text: 'Enter when your 10K is' },
        { name: 'Choose training days', text: 'Select which days you can run' },
        { name: 'Generate plan', text: 'Get a complete 10–14 week schedule' },
      ],
    },
    relatedPageIds: ['plan:half-marathon-training-plan', 'plan:5k-training-plan'],
  },
  {
    id: generatePageId('plan', '5k-training-plan'),
    slug: '5k-training-plan',
    tool: 'plan',
    path: '/plan/5k-training-plan',
    title: 'Free 5K Training Plan Generator | TrainPace',
    description: 'Generate a free personalized 5K training plan. 8–12 week periodized schedule for beginners to advanced runners. Export to Google Calendar.',
    h1: 'Free 5K Training Plan',
    intro: 'The 5K is the perfect race for runners at every level. Whether you\'re running your first 5K or chasing a PR, a structured training plan makes the difference.',
    bullets: [
      '8–12 week 5K training schedule',
      'Beginner to advanced options',
      'Interval-focused workouts to build speed',
      'Export to Google or Apple Calendar',
    ],
    cta: { href: '/plan', label: 'Build My 5K Plan' },
    faq: [
      { question: 'How long does it take to train for a 5K?', answer: 'The TrainPace builder makes 8 weeks for beginners, 10 for intermediate runners, and 12 for advanced runners. The beginner plan starts near 17 km a week with 4 running days, so if you are brand new to running, build up to that with easy running or run/walk first.' },
      { question: 'What is a good 5K time for a beginner?', answer: 'A first 5K finish is a great achievement regardless of time. Beginners typically finish in 35–45 minutes. A sub-30 minute 5K (6:00/km) is a common intermediate goal. Use the VDOT Calculator with any race time to get your optimal training paces.' },
      { question: 'How many days per week should I run for a 5K?', answer: 'Three to four days per week is ideal for 5K training. More than that increases injury risk for developing runners. Key sessions: one interval workout, one tempo run, one long run (relatively speaking), and one easy recovery run.' },
    ],
    howTo: {
      name: 'How to Build a 5K Training Plan',
      description: 'Generate a personalized 5K training plan',
      steps: [
        { name: 'Select 5K', text: 'Choose 5K as your goal race distance' },
        { name: 'Set your race date', text: 'Enter when your 5K is' },
        { name: 'Choose your days', text: 'Pick which days you can train' },
        { name: 'Generate plan', text: 'Get a complete 8–12 week schedule with exact paces' },
      ],
    },
    relatedPageIds: ['plan:10k-training-plan', 'plan:5k-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', 'marathon-training-plan-beginners'),
    slug: 'marathon-training-plan-beginners',
    tool: 'plan',
    path: '/plan/marathon-training-plan-beginners',
    title: 'Marathon Training Plan for Beginners | Free Generator',
    description: 'Free beginner marathon training plan. 16-week periodized schedule with easy progression from base to race day. Export to Google Calendar.',
    h1: 'Beginner Marathon Training Plan',
    intro: 'Running your first marathon? The beginner plan runs 16 weeks with a gradual mileage build and a lighter week every 4th week. It assumes you already run regularly; here\'s how to get to the start line healthy.',
    bullets: [
      '16 weeks, the default beginner marathon length',
      'Running 4 days a week: about 33 rising to 53 km/week',
      'Long run builds to about 22 km, 3 weeks before race day',
      'Complete periodization: base, development, sharpening, taper',
    ],
    cta: { href: '/plan', label: 'Build My Beginner Marathon Plan' },
    faq: [
      { question: 'Can a beginner run a marathon?', answer: 'Yes, with a base in place. The beginner plan starts near 33 km a week with 4 running days, so build up to roughly that with easy running before week 1. From there the keys are gradual progression, consistent easy running, and protecting the long run each week.' },
      { question: 'How much should a beginner run per week for a marathon?', answer: 'With 4 running days, the TrainPace beginner plan starts near 33 km a week and peaks near 53 km. A fifth day adds about 7 to 9 km a week. The long run builds from about 14 km to about 22 km, 3 weeks before race day. Many coaches prefer a longer peak long run; if you want one, set Intermediate (18 weeks, long run near 31 km) once your mileage supports it.' },
      { question: 'Should beginners do intervals when training for a marathon?', answer: 'Not early on. In the beginner plan the first 5 weeks are easy runs and a long run only. Tempo runs start in the development phase, and intervals are added in the sharpening phase.' },
    ],
    howTo: {
      name: 'How to Follow a Beginner Marathon Training Plan',
      description: 'A step-by-step guide for first-time marathoners',
      steps: [
        { name: 'Select Marathon', text: 'Choose Marathon as your goal race' },
        { name: 'Set beginner level', text: 'Choose Beginner fitness level in the plan generator' },
        { name: 'Set a race date 16+ weeks out', text: 'The beginner plan is 16 weeks; a closer date shortens it' },
        { name: 'Generate and export', text: 'Get your plan and export to calendar for daily reminders' },
      ],
    },
    relatedPageIds: ['plan:marathon-training-plan', 'plan:half-marathon-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', '16-week-marathon-training-plan'),
    slug: '16-week-marathon-training-plan',
    tool: 'plan',
    path: '/plan/16-week-marathon-training-plan',
    title: '16-Week Marathon Training Plan | Free Generator | TrainPace',
    description: 'Free 16-week marathon training plan. Week-by-week schedule with daily workouts and pace zones for beginner or intermediate runners. Export to calendar.',
    h1: '16-Week Marathon Training Plan',
    intro: 'Sixteen weeks is the default beginner marathon plan in the TrainPace builder, and intermediate or advanced runners get 16 weeks when their race is 16 weeks away. Four phases plus race week, 16 weeks, one finish line.',
    bullets: [
      '16 weeks of marathon-specific periodization',
      'Beginner, 4 days a week: about 33 rising to 53 km/week, long run near 22 km',
      'Intermediate, 4 days a week: about 47 rising to 70 km/week, long run near 29 km',
      'Export to Google or Apple Calendar with one click',
    ],
    cta: { href: '/plan', label: 'Build My 16-Week Plan' },
    faq: [
      { question: 'Is 16 weeks enough time to train for a marathon?', answer: 'Yes, for runners who are already running regularly. With 4 running days, the beginner setting starts near 33 km a week and the intermediate setting near 47 km, so you need roughly that base before week 1. If you are starting from scratch, build easy mileage first.' },
      { question: 'What should my long run peak be in a 16-week marathon plan?', answer: 'In the TrainPace builder the long run peaks 3 weeks before race day: near 22 km on the beginner setting and near 29 km on the intermediate setting. Then come a 2-week taper and race week, with volume dropping while short tempo work continues.' },
      { question: 'How many days per week does a 16-week marathon plan require?', answer: 'You choose the days in the builder; four or five suits most runners. Every week has a long run and easy runs, tempo runs start in the development phase, and intervals are added in the sharpening phase.' },
    ],
    howTo: {
      name: 'How to follow a 16-week marathon training plan',
      description: 'Build a structured 16-week marathon training schedule',
      steps: [
        { name: 'Select Marathon', text: 'Choose Marathon as your goal race distance' },
        { name: 'Set your race date', text: 'Enter a race date 16 weeks out; the plan counts back from it' },
        { name: 'Choose your level', text: 'Beginner gives 16 weeks by default; Intermediate is fitted to 16 weeks' },
        { name: 'Generate and export', text: 'Get your week-by-week plan and export to calendar' },
      ],
    },
    relatedPageIds: ['plan:marathon-training-plan', 'plan:20-week-marathon-training-plan'],
  },
  {
    id: generatePageId('plan', '20-week-marathon-training-plan'),
    slug: '20-week-marathon-training-plan',
    tool: 'plan',
    path: '/plan/20-week-marathon-training-plan',
    title: '20-Week Marathon Training Plan | Free Generator | TrainPace',
    description: 'Free 20-week marathon training plan for experienced runners. Seven weeks of base, then development, sharpening, and taper. Export to calendar.',
    h1: '20-Week Marathon Training Plan',
    intro: 'Twenty weeks is the longest plan in the TrainPace builder, and it is the advanced marathon setting: 5+ years of running and over 70 km a week. Beginners get 16 weeks and intermediate runners 18, even with a race further away, because their plans start from lower volume.',
    bullets: [
      '20 weeks from base building to taper',
      '7 weeks base, 5 development, 5 sharpening, 2 taper, then race week',
      'Advanced setting, 4 days a week: about 66 rising to 105 km/week',
      'Export full schedule to Google or Apple Calendar',
    ],
    cta: { href: '/plan', label: 'Build My 20-Week Plan' },
    faq: [
      { question: 'Who should use a 20-week marathon training plan?', answer: 'In the TrainPace builder, experienced runners on the advanced setting. If you are a first-timer with 20 weeks to go, spend the first 4 weeks running easy and consistently, then start the 16-week beginner plan; set the same race date and the builder starts it at the right time.' },
      { question: 'How does a 20-week marathon plan differ from a 16-week plan?', answer: 'The 20-week advanced plan has 7 weeks of base running (easy runs and a long run) before tempo work starts, against 5 weeks in a 16-week plan, and it builds to much higher weekly volume. Both end with a 2-week taper and race week.' },
    ],
    howTo: {
      name: 'How to follow a 20-week marathon training plan',
      description: 'Build a complete 20-week marathon training schedule from base to race day',
      steps: [
        { name: 'Select Marathon', text: 'Choose Marathon as your goal race distance' },
        { name: 'Set race date 20 weeks out', text: 'Enter a race date at least 20 weeks from today' },
        { name: 'Choose Advanced', text: 'Only the advanced setting produces a 20-week plan' },
        { name: 'Generate and export', text: 'Get your plan and export to calendar for daily workout reminders' },
      ],
    },
    relatedPageIds: ['plan:marathon-training-plan', 'plan:16-week-marathon-training-plan'],
  },
  {
    id: generatePageId('plan', 'half-marathon-training-plan-beginners'),
    slug: 'half-marathon-training-plan-beginners',
    tool: 'plan',
    path: '/plan/half-marathon-training-plan-beginners',
    title: 'Half Marathon Training Plan for Beginners | Free | TrainPace',
    description: 'Free beginner half marathon training plan. 12-week schedule with easy base building, gradual speed work, and a 2-week taper. Export to calendar.',
    h1: 'Beginner Half Marathon Training Plan',
    intro: 'Your first half marathon is 13.1 miles (21.1 km) of structured accomplishment. The 12-week beginner plan builds a regular runner into a confident half marathon finisher.',
    bullets: [
      '12 weeks, the default beginner half marathon length',
      'Running 4 days a week: about 27 rising to 46 km/week',
      'Long run builds to about 19 km, 3 weeks before race day',
      'Export to Google or Apple Calendar',
    ],
    cta: { href: '/plan', label: 'Build My Beginner Half Plan' },
    faq: [
      { question: 'How long should I train for my first half marathon?', answer: 'The TrainPace beginner plan is 12 weeks: base building (weeks 1–4), development (weeks 5–7), sharpening (weeks 8–9), a 2-week taper (weeks 10–11), and race week. With 4 running days it starts near 27 km a week; if you are very new to running, start with a 5K or 10K plan first.' },
      { question: 'How far should my longest run be before a half marathon?', answer: 'In the beginner plan the long run peaks near 19 km, 3 weeks before race day. You don\'t need to run the full 21.1 km in training — race-day adrenaline and taper will get you to the finish.' },
      { question: 'Can I walk during a half marathon?', answer: 'Absolutely. Many first-time half marathoners use a run/walk strategy, especially in the first few km. If you plan to walk on race day, practise the same run/walk pattern on your long runs.' },
    ],
    howTo: {
      name: 'How to follow a beginner half marathon training plan',
      description: 'Build a 16-week first half marathon training schedule',
      steps: [
        { name: 'Select Half Marathon', text: 'Choose Half Marathon as your goal race' },
        { name: 'Set your race date', text: 'Enter when your half marathon is' },
        { name: 'Choose Beginner', text: 'Select Beginner fitness level for appropriate progression' },
        { name: 'Generate and export', text: 'Get your 12-week plan and export to calendar' },
      ],
    },
    relatedPageIds: ['plan:half-marathon-training-plan', 'plan:10k-training-plan'],
  },

  // ==========================================================================
  // Plan-length and goal gap fill. Week counts, volumes and long-run peaks are
  // what generateTrainingPlan() produces (PLAN_WEEKS caps the length; a race
  // date closer than that shortens the plan to fit).
  // ==========================================================================
  {
    id: generatePageId('plan', '12-week-marathon-training-plan'),
    slug: '12-week-marathon-training-plan',
    tool: 'plan',
    path: '/plan/12-week-marathon-training-plan',
    title: '12-Week Marathon Training Plan | Free Generator | TrainPace',
    description: 'Free 12-week marathon training plan for runners who already have a base. Base, development, sharpening, and a 2-week taper. Export to calendar.',
    h1: '12-Week Marathon Training Plan',
    intro: 'Twelve weeks is a short marathon build. It works when you are already running regularly and the race is close; it is not enough time to build a base from scratch. Set a race date 12 weeks out and the plan builder fits every phase into the time you have.',
    bullets: [
      '4 weeks base, 3 development, 2 sharpening, 2 taper, then race week',
      'Intermediate setting, 4 days a week: about 47 rising to 62 km/week',
      'Long run peaks near 26 km on the intermediate setting',
      'Every 4th week drops volume by 20% for recovery',
    ],
    cta: { href: '/plan', label: 'Build My 12-Week Plan' },
    faq: [
      { question: 'Is 12 weeks enough to train for a marathon?', answer: 'For a runner who already runs 40-55 km a week, 12 weeks is enough to finish well. It is tight for a big PR and too short for a first marathon from a low base. A 16-20 week plan gives more room to build long-run endurance.' },
      { question: 'How long is the longest run in a 12-week marathon plan?', answer: 'In the TrainPace generator the long run peaks near 26 km on the intermediate setting and near 19 km on the beginner setting, because a 12-week plan cannot reach the volume of a full-length build. If you need a longer peak long run, choose a race further away.' },
      { question: 'How does the plan builder make a 12-week plan?', answer: 'Each level has a default length (16-20 weeks for the marathon). When your race date is closer, the builder shortens the plan to the weeks available and keeps the same phase order: base, development, sharpening, a 2-week taper, and race week.' },
    ],
    howTo: {
      name: 'How to build a 12-week marathon training plan',
      description: 'Generate a compressed marathon plan that fits a race 12 weeks away',
      steps: [
        { name: 'Select Marathon', text: 'Choose Marathon as your goal race' },
        { name: 'Set a race date 12 weeks out', text: 'The builder fits the plan into the weeks before your race' },
        { name: 'Choose your level honestly', text: 'Intermediate assumes 40-60 km a week of current running' },
        { name: 'Generate and export', text: 'Review the weekly volume, then export to your calendar' },
      ],
    },
    relatedPageIds: ['plan:16-week-marathon-training-plan', 'plan:marathon-training-plan'],
  },
  {
    id: generatePageId('plan', '12-week-half-marathon-training-plan'),
    slug: '12-week-half-marathon-training-plan',
    tool: 'plan',
    path: '/plan/12-week-half-marathon-training-plan',
    title: '12-Week Half Marathon Training Plan | Free | TrainPace',
    description: 'Free 12-week half marathon training plan. Week-by-week schedule with easy, tempo, interval, and long runs, a 2-week taper, and calendar export.',
    h1: '12-Week Half Marathon Training Plan',
    intro: 'Twelve weeks is the standard length for a beginner half marathon in the TrainPace plan builder, and a focused block for intermediate runners with a race coming up. Pick your level and set the race date; the builder lays out each week with paced workouts.',
    bullets: [
      '4 weeks base, 3 development, 2 sharpening, 2 taper, then race week',
      'Beginner, 4 days a week: about 27 rising to 46 km/week',
      'Intermediate, 4 days a week: about 40 rising to 57 km/week',
      'Long run peaks near 19 km (beginner) or 24 km (intermediate)',
    ],
    cta: { href: '/plan', label: 'Build My 12-Week Half Plan' },
    faq: [
      { question: 'Is 12 weeks enough to train for a half marathon?', answer: 'Yes, if you are already running regularly. Twelve weeks is the default beginner half marathon length in the TrainPace builder, and the beginner setting starts near 27 km a week (4 running days) with an 11 km long run, so build to that first if you are below it. Intermediate runners default to 14 weeks but can fit a good block into 12.' },
      { question: 'How far is the longest run in a 12-week half marathon plan?', answer: 'The generator peaks the long run near 19 km on the beginner setting and near 24 km on the intermediate setting, about 3 weeks before race day.' },
      { question: 'How many days a week does the plan use?', answer: 'You choose which days you can train. The builder schedules a long run, quality sessions, and easy runs across those days.' },
    ],
    howTo: {
      name: 'How to build a 12-week half marathon training plan',
      description: 'Generate a 12-week half marathon schedule',
      steps: [
        { name: 'Select Half Marathon', text: 'Choose Half Marathon as your goal race' },
        { name: 'Set a race date 12 weeks out', text: 'Beginners get 12 weeks by default; other levels are fitted to the date' },
        { name: 'Pick your training days', text: 'Choose the days you can run each week' },
        { name: 'Generate and export', text: 'Get your week-by-week plan and export to calendar' },
      ],
    },
    relatedPageIds: ['plan:16-week-half-marathon-training-plan', 'plan:half-marathon-training-plan', 'plan:half-marathon-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', '16-week-half-marathon-training-plan'),
    slug: '16-week-half-marathon-training-plan',
    tool: 'plan',
    path: '/plan/16-week-half-marathon-training-plan',
    title: '16-Week Half Marathon Training Plan | TrainPace',
    description:
      'Plan 16 weeks of half marathon training with a base block, race-specific workouts, and a taper. See how to fit the schedule to your fitness.',
    h1: '16-Week Half Marathon Training Plan',
    intro:
      'A 16-week runway leaves room to establish a sustainable routine before race-specific work. Use the opening weeks to build consistency and see how you recover from longer runs. Later, add some half-marathon effort and practise fueling on the same kind of terrain you expect on race day.',
    bullets: [
      'Weeks 1–5: Start with the frequency and weekly mileage you can already sustain. Make the spacing between harder days part of the plan.',
      'Weeks 6–9: Build the long run as recovery allows. Hold steady for a week if soreness or fatigue is accumulating.',
      'Weeks 10–13: Try a controlled race-specific workout, such as 3 × 10 minutes at expected half-marathon effort with easy jogging between efforts. Leave the next run easy.',
      'Weeks 14–16: Finish your longest remaining outings early in this block, then reduce volume as race day nears. Keep any brief race-pace work comfortable.',
    ],
    initialInputs: { weeks: 16 },
    cta: { href: '/plan/16-week-half-marathon-training-plan', label: 'Build a Half Marathon Plan' },
    faq: [
      {
        question: 'Can I use 16 weeks if I am a beginner?',
        answer: 'Yes. The plan builder on this page makes a 16-week half marathon plan for every fitness level. Choose the level that matches your current mileage and running experience.',
      },
      {
        question: 'Why is my generated plan shorter than 16 weeks?',
        answer: 'Your race is less than 16 full weeks away. The plan starts on the next Monday and is shortened to fit the weeks left before race day. Pick a later race to get all 16 weeks.',
      },
      {
        question: 'Do I need to run 21.1 km before race day?',
        answer: 'You can prepare without covering the full distance in training. Choose a long run you can complete at easy effort and recover from in time for your next sessions. Use one of those runs to practise pacing and fueling.',
      },
    ],
    relatedPageIds: ['plan:half-marathon-training-plan', 'plan:12-week-half-marathon-training-plan', 'plan:half-marathon-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', '8-week-5k-training-plan'),
    slug: '8-week-5k-training-plan',
    tool: 'plan',
    path: '/plan/8-week-5k-training-plan',
    title: '8-Week 5K Training Plan | Free Generator | TrainPace',
    description: 'Free 8-week 5K training plan. Base, speed development, sharpening, and a 1-week taper with paced workouts. Export to Google or Apple Calendar.',
    h1: '8-Week 5K Training Plan',
    intro: 'Eight weeks is enough to sharpen for a 5K: a short base, interval and tempo work, then a light final week. It is the default beginner 5K length in the TrainPace plan builder, and intermediate runners can fit their plan into 8 weeks by setting the race date.',
    bullets: [
      '2 weeks base, 2 development, 2 sharpening, 1 taper, then race week',
      'Beginner, 4 days a week: about 17 rising to 30 km/week',
      'Intermediate, 4 days a week: about 27 rising to 38 km/week',
      'Workouts use your own easy, tempo, and interval paces',
    ],
    cta: { href: '/plan', label: 'Build My 8-Week 5K Plan' },
    faq: [
      { question: 'Can I improve my 5K in 8 weeks?', answer: 'Yes. Eight weeks of consistent running with one or two quality sessions a week is enough to see a clear 5K improvement, especially if you have not done structured speed work before.' },
      { question: 'What does an 8-week 5K plan include?', answer: 'Easy runs, a weekly long run, tempo and interval sessions, a recovery week, a 1-week taper, and race week. Paces come from the TrainPace calculator if you open the builder from your results.' },
      { question: 'Is an 8-week 5K plan suitable for beginners?', answer: 'It is the default beginner length, but the beginner setting starts near 17 km a week with 4 running days. If you cannot yet run that comfortably, build up with easy running or run/walk before starting the plan.' },
    ],
    howTo: {
      name: 'How to build an 8-week 5K training plan',
      description: 'Generate an 8-week 5K schedule with paced workouts',
      steps: [
        { name: 'Get your paces', text: 'Enter a recent race in the pace calculator and choose Build plan' },
        { name: 'Select 5K', text: 'Choose 5K as your goal race' },
        { name: 'Set a race date 8 weeks out', text: 'Beginners get 8 weeks by default; other levels are fitted to the date' },
        { name: 'Generate and export', text: 'Get your plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['plan:5k-training-plan', 'plan:5k-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', '10-week-10k-training-plan'),
    slug: '10-week-10k-training-plan',
    tool: 'plan',
    path: '/plan/10-week-10k-training-plan',
    title: '10-Week 10K Training Plan | Free Generator | TrainPace',
    description: 'Free 10-week 10K training plan with base, development, sharpening, and taper phases. Paced tempo and interval workouts. Export to calendar.',
    h1: '10-Week 10K Training Plan',
    intro: 'Ten weeks gives a 10K block room for a real base phase before the harder sessions. It is the default beginner 10K length in the TrainPace plan builder; intermediate runners can fit their plan into 10 weeks by setting the race date.',
    bullets: [
      '3 weeks base, 2 development, 3 sharpening, 1 taper, then race week',
      'Beginner, 4 days a week: about 20 rising to 37 km/week',
      'Intermediate, 4 days a week: about 33 rising to 46 km/week',
      'Long run peaks near 15 km (beginner) or 19 km (intermediate)',
    ],
    cta: { href: '/plan', label: 'Build My 10-Week 10K Plan' },
    faq: [
      { question: 'Is 10 weeks enough to train for a 10K?', answer: 'Yes. Ten weeks is enough to build aerobic volume and add tempo and interval work for a 10K, whether it is your first or you are chasing a PR.' },
      { question: 'How long is the longest run in a 10-week 10K plan?', answer: 'The TrainPace generator peaks the long run near 15 km on the beginner setting and near 19 km on the intermediate setting. Running further than race distance in training makes 10 km feel more manageable.' },
      { question: 'What paces does the plan use?', answer: 'Open the plan builder from your pace calculator results and it uses your own easy, tempo, and interval paces. Without them it uses typical paces for your chosen level.' },
    ],
    howTo: {
      name: 'How to build a 10-week 10K training plan',
      description: 'Generate a 10-week 10K schedule',
      steps: [
        { name: 'Get your paces', text: 'Enter a recent race in the pace calculator and choose Build plan' },
        { name: 'Select 10K', text: 'Choose 10K as your goal race' },
        { name: 'Set a race date 10 weeks out', text: 'Beginners get 10 weeks by default; other levels are fitted to the date' },
        { name: 'Generate and export', text: 'Get your plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['plan:10k-training-plan', 'plan:10k-training-plan-beginners'],
  },
  {
    id: generatePageId('plan', '5k-training-plan-beginners'),
    slug: '5k-training-plan-beginners',
    tool: 'plan',
    path: '/plan/5k-training-plan-beginners',
    title: '5K Training Plan for Beginners | Free Generator | TrainPace',
    description: 'Free beginner 5K training plan. 8 weeks of easy runs, gentle speed work, and a taper, built from your days and pace. Export to calendar.',
    h1: 'Beginner 5K Training Plan',
    intro: 'The beginner 5K plan is for runners with under two years of running and fewer than 30 km a week. It runs 8 weeks: mostly easy running, a little speed work introduced gradually, a recovery week, and a light final week before the race.',
    bullets: [
      '8 weeks, the default beginner 5K length',
      'Running 4 days a week: about 17 rising to 30 km/week',
      'Long run builds to about 12 km',
      'You choose the days you run; the plan fits around them',
    ],
    cta: { href: '/plan', label: 'Build My Beginner 5K Plan' },
    faq: [
      { question: 'Who is the beginner 5K plan for?', answer: 'Runners with less than two years of running who currently run under 30 km a week. The first week is about 17 km over 4 running days, so you should be able to run 20-30 minutes continuously before you start.' },
      { question: 'What if I cannot run 17 km a week yet?', answer: 'Spend a few weeks building up with easy running or run/walk until three or four 20-30 minute runs a week feel comfortable, then start the plan. The plan builder does not generate run/walk sessions.' },
      { question: 'How fast should a beginner run easy runs?', answer: 'Slow enough to talk in full sentences. If you open the builder from your pace calculator results, the plan uses your own easy pace range.' },
    ],
    howTo: {
      name: 'How to build a beginner 5K training plan',
      description: 'Generate an 8-week first 5K schedule',
      steps: [
        { name: 'Select 5K', text: 'Choose 5K as your goal race' },
        { name: 'Set your race date', text: 'Pick a date at least 8 weeks away for the full plan' },
        { name: 'Choose Beginner', text: 'Select Beginner for the lowest starting volume' },
        { name: 'Generate and export', text: 'Get your 8-week plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['plan:5k-training-plan', 'plan:8-week-5k-training-plan'],
  },
  {
    id: generatePageId('plan', '10k-training-plan-beginners'),
    slug: '10k-training-plan-beginners',
    tool: 'plan',
    path: '/plan/10k-training-plan-beginners',
    title: '10K Training Plan for Beginners | Free Generator | TrainPace',
    description: 'Free beginner 10K training plan. 10 weeks of easy running, gradual tempo and interval work, and a taper. Fits your schedule. Export to calendar.',
    h1: 'Beginner 10K Training Plan',
    intro: 'The beginner 10K plan runs 10 weeks for runners who are newer to the sport or coming up from the 5K. Most running stays easy, quality sessions are added gradually, and every 4th week is lighter so the body can absorb the work.',
    bullets: [
      '10 weeks, the default beginner 10K length',
      'Running 4 days a week: about 20 rising to 37 km/week',
      'Long run builds to about 15 km',
      'Every 4th week drops volume by 20% for recovery',
    ],
    cta: { href: '/plan', label: 'Build My Beginner 10K Plan' },
    faq: [
      { question: 'Who is the beginner 10K plan for?', answer: 'Runners with less than two years of running and under 30 km a week. The plan starts near 20 km a week with 4 running days, so you should already be running three or four times a week.' },
      { question: 'Should I run a 5K before my first 10K?', answer: 'It helps but is not required. A 5K gives you a race time to set training paces, and the beginner 5K plan is a shorter 8-week starting point.' },
      { question: 'How long is the longest run in the beginner 10K plan?', answer: 'About 15 km, reached late in the plan. Running past 10 km in training makes race day feel more manageable.' },
    ],
    howTo: {
      name: 'How to build a beginner 10K training plan',
      description: 'Generate a 10-week first 10K schedule',
      steps: [
        { name: 'Select 10K', text: 'Choose 10K as your goal race' },
        { name: 'Set your race date', text: 'Pick a date at least 10 weeks away for the full plan' },
        { name: 'Choose Beginner', text: 'Select Beginner for the lowest starting volume' },
        { name: 'Generate and export', text: 'Get your 10-week plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['plan:10k-training-plan', 'plan:10-week-10k-training-plan'],
  },
  {
    id: generatePageId('plan', 'sub-4-marathon-training-plan'),
    slug: 'sub-4-marathon-training-plan',
    tool: 'plan',
    path: '/plan/sub-4-marathon-training-plan',
    title: 'Sub-4 Marathon Training Plan | Free Generator | TrainPace',
    description: 'Free sub-4 hour marathon training plan with workouts paced for 5:41/km (9:09/mi) race pace. Get your zones, then build the plan. Export to calendar.',
    h1: 'Sub-4 Hour Marathon Training Plan',
    intro: 'Breaking 4 hours means averaging 5:41/km (9:09/mi) for 42.2 km. Get your training paces from the sub-4 pace calculator, choose Build plan from the results, and the plan builder schedules every easy run, tempo, interval, and long run at those paces.',
    bullets: [
      'Race pace: 5:41/km or 9:09/mile',
      'Calculator ranges for this goal: easy 6:49-7:23/km, tempo 5:19-5:34/km',
      'Intermediate setting, 18 weeks, 4 days a week: about 47 rising to 74 km/week',
      'Long run peaks near 31 km on the intermediate setting',
    ],
    cta: { href: '/calculator/sub-4-marathon-pace', label: 'Get Sub-4 Paces, Then Build Plan' },
    faq: [
      { question: 'How do I make the plan use sub-4 paces?', answer: 'Enter 3:59:59 for the marathon in the pace calculator and choose Build plan from the results. The builder then uses those easy, tempo, and interval paces. Typing a goal time into the plan form only labels the plan.' },
      { question: 'How long should a sub-4 marathon plan be?', answer: 'The TrainPace builder uses 16 weeks for beginners, 18 for intermediate runners, and 20 for advanced runners. A closer race date shortens the plan to fit.' },
      { question: 'What weekly mileage do I need for a sub-4 marathon?', answer: 'On the intermediate setting the plan builds from about 47 to about 74 km a week with 4 running days, or about 57 to 86 km with 5. Many runners break 4 hours on less, but consistent volume and long runs near 30 km make the second half far more comfortable.' },
    ],
    howTo: {
      name: 'How to build a sub-4 marathon training plan',
      description: 'Generate a marathon plan paced for a sub-4 finish',
      steps: [
        { name: 'Get sub-4 paces', text: 'Enter 3:59:59 for the marathon in the pace calculator' },
        { name: 'Choose Build plan', text: 'Open the plan builder from your results so it uses those paces' },
        { name: 'Set race date and level', text: 'Pick your marathon date and an honest fitness level' },
        { name: 'Generate and export', text: 'Get your week-by-week plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['pace:sub-4-marathon-pace', 'plan:marathon-training-plan'],
  },
  {
    id: generatePageId('plan', 'sub-2-hour-half-marathon-training-plan'),
    slug: 'sub-2-hour-half-marathon-training-plan',
    tool: 'plan',
    path: '/plan/sub-2-hour-half-marathon-training-plan',
    title: 'Sub-2 Hour Half Marathon Training Plan | Free | TrainPace',
    description: 'Free sub-2 hour half marathon training plan with workouts paced for 5:41/km (9:09/mi). Get your zones, then build the plan. Export to calendar.',
    h1: 'Sub-2 Hour Half Marathon Training Plan',
    intro: 'Breaking 2 hours in the half marathon means averaging 5:41/km (9:09/mi) for 21.1 km. Get your training paces from the sub-2 pace calculator, choose Build plan from the results, and the plan builder paces every session for that goal.',
    bullets: [
      'Race pace: 5:41/km or 9:09/mile',
      'Calculator ranges for this goal: easy 6:49-7:23/km, tempo 5:29-5:45/km',
      'Beginner setting, 12 weeks, 4 days a week: about 27 rising to 46 km/week',
      'Intermediate setting: 14 weeks, long run peaking near 26 km',
    ],
    cta: { href: '/calculator/sub-2-hour-half-marathon-pace', label: 'Get Sub-2 Paces, Then Build Plan' },
    faq: [
      { question: 'How do I make the plan use sub-2 paces?', answer: 'Enter 1:59:59 for the half marathon in the pace calculator and choose Build plan from the results. The builder then uses those paces. Typing a goal time into the plan form only labels the plan.' },
      { question: 'How long should a sub-2 half marathon plan be?', answer: 'The TrainPace builder uses 12 weeks for beginners, 14 for intermediate runners, and 16 for advanced runners. A closer race date shortens the plan to fit.' },
      { question: 'What 10K time suggests sub-2 half marathon fitness?', answer: 'By VDOT equivalence, a 2:00 half marathon matches about 54:07 for 10K. If your recent 10K is near 54 minutes or faster, sub-2 is a realistic target.' },
    ],
    howTo: {
      name: 'How to build a sub-2 hour half marathon training plan',
      description: 'Generate a half marathon plan paced for a sub-2 finish',
      steps: [
        { name: 'Get sub-2 paces', text: 'Enter 1:59:59 for the half marathon in the pace calculator' },
        { name: 'Choose Build plan', text: 'Open the plan builder from your results so it uses those paces' },
        { name: 'Set race date and level', text: 'Pick your race date and an honest fitness level' },
        { name: 'Generate and export', text: 'Get your week-by-week plan and export it to your calendar' },
      ],
    },
    relatedPageIds: ['pace:sub-2-hour-half-marathon-pace', 'plan:half-marathon-training-plan'],
  },
];

/**
 * Get all SEO page configurations
 */
export function getAllSeoPages(): SeoPageConfig[] {
  return [
    ...calculatorSeoPages,
    ...fuelSeoPages,
    ...elevationGuideSeoPages,
    ...raceSeoPages,
    ...planSeoPages,
  ];
}

// =============================================================================
// Internal links (hub lists + per-page "Related"), shaped like paceGuideLinks
// =============================================================================

const toLink = (p: SeoPageConfig) => ({ href: p.path, label: p.h1 });
const seoPageById = new Map(getAllSeoPages().map((p) => [p.id, p]));

/** Goal-time pace pages (sub-X), listed on the /calculator hub. */
export const goalPaceLinks = calculatorSeoPages
  .filter((p) => p.slug.startsWith('sub-'))
  .map(toLink);

/** Distance and workout calculators (5K, easy, threshold...), listed on the /calculator hub. */
export const paceToolLinks = calculatorSeoPages
  .filter((p) => !p.slug.startsWith('sub-') && !comparisonLinks.some((c) => c.path === p.path))
  .map(toLink);

/** Guides listed on the /fuel and /elevation-finder hubs. */
export const fuelGuideLinks = fuelSeoPages.map(toLink);
export const elevationGuideLinks = elevationGuideSeoPages.map(toLink);

/** Every plan landing page, listed on the /plan hub. */
export const planGuideLinks = planSeoPages.map(toLink);

/** A page's relatedPageIds resolved to links; unknown ids are dropped. */
export function getRelatedLinks(page: SeoPageConfig) {
  return (page.relatedPageIds ?? [])
    .map((id) => seoPageById.get(id))
    .filter((p): p is SeoPageConfig => Boolean(p))
    .map(toLink);
}

/**
 * Get SEO URL with base
 */
export function getSeoUrl(path: string): string {
  return withBaseUrl(path);
}
