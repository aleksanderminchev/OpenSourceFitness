-- Exercise categories: body part, movement pattern and kind of resistance, plus
-- corrections to the free-exercise-db data found in an audit on 17 December 2026.
--
-- body_part and resistance are worked out by Postgres from other columns, so custom
-- exercises get them too. pattern is set here for the built-in exercises (by name
-- rules, then checked by hand) and chosen by you for custom ones.
--
-- If 20261216210100_exercise_catalogue.sql is ever run again by hand, run this file
-- after it: the catalogue's upsert would put the corrected values back.

alter table public.exercises
  add column if not exists pattern text check (pattern in (
    'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull',
    'squat', 'lunge', 'hinge', 'hip_extension', 'knee_extension', 'knee_flexion',
    'hip_abduction', 'hip_adduction', 'calf_raise',
    'chest_fly', 'shoulder_raise', 'rear_delt', 'shrug',
    'elbow_flexion', 'elbow_extension', 'wrist', 'neck',
    'core_flexion', 'core_rotation', 'core_stability',
    'olympic', 'carry', 'jump', 'cardio', 'mobility', 'other'));

alter table public.exercises
  add column if not exists body_part text generated always as (
    case
      when category = 'cardio' then 'cardio'
      when category in ('olympic weightlifting', 'strongman') then 'full body'
      else case primary_muscles[1]
        when 'chest'       then 'chest'
        when 'lats'        then 'back'
        when 'middle back' then 'back'
        when 'lower back'  then 'back'
        when 'traps'       then 'back'
        when 'shoulders'   then 'shoulders'
        when 'biceps'      then 'arms'
        when 'triceps'     then 'arms'
        when 'forearms'    then 'arms'
        when 'quadriceps'  then 'legs'
        when 'hamstrings'  then 'legs'
        when 'glutes'      then 'legs'
        when 'calves'      then 'legs'
        when 'adductors'   then 'legs'
        when 'abductors'   then 'legs'
        when 'abdominals'  then 'core'
        when 'neck'        then 'neck'
        else 'other'
      end
    end) stored;

alter table public.exercises
  add column if not exists resistance text generated always as (
    case
      when name ~* 'smith' then 'smith'
      when equipment in ('barbell', 'e-z curl bar') then 'barbell'
      when equipment = 'machine' then 'machine'
      when equipment = 'cable' then 'cable'
      when equipment in ('dumbbell', 'kettlebells') then 'dumbbell'
      when equipment = 'body only' then 'body weight'
      when equipment = 'bands' then 'bands'
      else 'other'
    end) stored;

create index if not exists exercises_pattern_idx on public.exercises (pattern, resistance);
create index if not exists exercises_body_part_idx on public.exercises (body_part);

-- Corrections ------------------------------------------------------------------

-- Flyes, curls and kickbacks are single-joint.
update public.exercises set mechanic = 'isolation' where user_id is null and id in (
  'Around_The_Worlds', 'Back_Flyes_-_With_Bands', 'Cross_Over_-_With_Bands',
  'Decline_Dumbbell_Flyes', 'Drag_Curl', 'Glute_Kickback', 'High_Cable_Curls',
  'Incline_Dumbbell_Flyes', 'Incline_Dumbbell_Flyes_-_With_A_Twist');
-- Rows are multi-joint.
update public.exercises set mechanic = 'compound' where user_id is null and id in (
  'Alternating_Kettlebell_Row', 'Incline_Bench_Pull', 'Lying_Cambered_Barbell_Row');
-- Good mornings are hinges like the deadlifts (pull); a pec deck and a bent press push.
update public.exercises set force = 'pull' where user_id is null and id in (
  'Good_Morning', 'Good_Morning_off_Pins', 'Hanging_Bar_Good_Morning',
  'Stiff_Leg_Barbell_Good_Morning');
update public.exercises set force = 'push' where user_id is null and id in ('Butterfly', 'Bent_Press');
-- A Pallof press resists rotation: it neither pushes nor pulls.
update public.exercises set force = 'static' where user_id is null and id in (
  'Pallof_Press', 'Pallof_Press_With_Rotation');
-- Equipment named in the exercise but recorded as something else.
update public.exercises set equipment = 'e-z curl bar' where user_id is null and id in (
  'Close-Grip_EZ_Bar_Curl', 'Decline_EZ_Bar_Triceps_Extension');
update public.exercises set equipment = 'machine' where user_id is null and id = 'Smith_Incline_Shoulder_Raise';
update public.exercises set equipment = 'bands' where user_id is null and id = 'Seated_Band_Hamstring_Curl';
update public.exercises set equipment = 'exercise ball' where user_id is null and id = 'Crunch_-_Legs_On_Exercise_Ball';
-- Frog hops are jumps, not a stretch.
update public.exercises set category = 'plyometrics' where user_id is null and id = 'Frog_Hops';
-- Static stretches are held, not counted.
update public.exercises set tracking_type = 'duration' where user_id is null and id in (
  'Leg-Up_Hamstring_Stretch', 'Shoulder_Stretch');

-- Movement patterns for the built-in exercises (generated, then checked) -----------
update public.exercises set pattern = 'calf_raise' where user_id is null and id in (
  'Barbell_Seated_Calf_Raise', 'Calf_Press', 'Calf_Press_On_The_Leg_Press_Machine', 'Calf_Raise_On_A_Dumbbell', 'Calf_Raises_-_With_Bands', 'Donkey_Calf_Raises', 'Dumbbell_Seated_One-Leg_Calf_Raise', 'Rocking_Standing_Calf_Raise', 'Seated_Calf_Raise', 'Smith_Machine_Calf_Raise', 'Smith_Machine_Reverse_Calf_Raises', 'Standing_Barbell_Calf_Raise', 'Standing_Calf_Raises', 'Standing_Dumbbell_Calf_Raise');
update public.exercises set pattern = 'cardio' where user_id is null and id in (
  'Aqua_Jogging', 'Bicycling', 'Bicycling_Stationary', 'Burpees', 'Elliptical_Trainer', 'Fan_Bike', 'Jogging_Treadmill', 'Jumping_Jacks', 'Kickboard_Swimming', 'Prowler_Sprint', 'Recumbent_Bike', 'Rope_Jumping', 'Rowing_On_Water', 'Rowing_Stationary', 'Running_Treadmill', 'Shadow_Boxing', 'Skating', 'Stairmaster', 'Step_Mill', 'Swimming_Backstroke', 'Swimming_Breaststroke', 'Swimming_Butterfly', 'Swimming_Freestyle', 'Trail_Running_Walking', 'Walking_Treadmill');
update public.exercises set pattern = 'carry' where user_id is null and id in (
  'Atlas_Stone_Trainer', 'Atlas_Stones', 'Backward_Drag', 'Bear_Crawl_Sled_Drags', 'Car_Deadlift', 'Conans_Wheel', 'Farmers_Walk', 'Forward_Drag_with_Press', 'Keg_Load', 'Log_Lift', 'Power_Stairs', 'Rickshaw_Carry', 'Sandbag_Load', 'Sled_Drag_-_Harness', 'Sled_Overhead_Backward_Walk', 'Sled_Push', 'Tire_Flip', 'Yoke_Walk');
update public.exercises set pattern = 'chest_fly' where user_id is null and id in (
  'Around_The_Worlds', 'Bodyweight_Flyes', 'Butterfly', 'Cable_Crossover', 'Cross_Over_-_With_Bands', 'Decline_Dumbbell_Flyes', 'Dumbbell_Flyes', 'Flat_Bench_Cable_Flyes', 'Incline_Cable_Flye', 'Incline_Dumbbell_Flyes', 'Incline_Dumbbell_Flyes_-_With_A_Twist', 'Low_Cable_Crossover', 'One-Arm_Flat_Bench_Dumbbell_Flye', 'Single-Arm_Cable_Crossover');
update public.exercises set pattern = 'core_flexion' where user_id is null and id in (
  '3_4_Sit-Up', 'Ab_Crunch_Machine', 'Air_Bike', 'Bent-Knee_Hip_Raise', 'Bottoms_Up', 'Butt-Ups', 'Cable_Crunch', 'Cable_Reverse_Crunch', 'Cable_Seated_Crunch', 'Cocoons', 'Cross-Body_Crunch', 'Crunch_-_Hands_Overhead', 'Crunch_-_Legs_On_Exercise_Ball', 'Crunches', 'Decline_Crunch', 'Decline_Reverse_Crunch', 'Exercise_Ball_Crunch', 'Exercise_Ball_Pull-In', 'Flat_Bench_Leg_Pull-In', 'Flat_Bench_Lying_Leg_Raise', 'Flutter_Kicks', 'Frog_Sit-Ups', 'Gorilla_Chin_Crunch', 'Hanging_Leg_Raise', 'Hanging_Pike', 'Jackknife_Sit-Up', 'Janda_Sit-Up', 'Knee_Hip_Raise_On_Parallel_Bars', 'Leg_Pull-In', 'Otis-Up', 'Press_Sit-Up', 'Reverse_Crunch', 'Rope_Crunch', 'Seated_Flat_Bench_Leg_Pull-In', 'Seated_Leg_Tucks', 'Side_Jackknife', 'Sit-Up', 'Standing_Rope_Crunch', 'Straight_Raises_on_Incline_Bench', 'Suspended_Reverse_Crunch', 'Tuck_Crunch', 'Weighted_Crunches', 'Weighted_Sit-Ups_-_With_Bands', 'Wind_Sprints');
update public.exercises set pattern = 'core_rotation' where user_id is null and id in (
  'Advanced_Kettlebell_Windmill', 'Alternate_Heel_Touchers', 'Barbell_Side_Bend', 'Bosu_Ball_Cable_Crunch_With_Side_Bends', 'Cable_Judo_Flip', 'Cable_Russian_Twists', 'Decline_Oblique_Crunch', 'Double_Kettlebell_Windmill', 'Dumbbell_Side_Bend', 'Elbow_to_Knee', 'Isometric_Wipers', 'Kettlebell_Windmill', 'Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists', 'Landmine_180s', 'Oblique_Crunches', 'Oblique_Crunches_-_On_The_Floor', 'One-Arm_High-Pulley_Cable_Side_Bends', 'Pallof_Press_With_Rotation', 'Plate_Twist', 'Russian_Twist', 'Seated_Barbell_Twist', 'Spell_Caster', 'Standing_Cable_Lift', 'Standing_Cable_Wood_Chop', 'Weighted_Ball_Side_Bend');
update public.exercises set pattern = 'core_stability' where user_id is null and id in (
  'Ab_Roller', 'Barbell_Ab_Rollout', 'Barbell_Ab_Rollout_-_On_Knees', 'Barbell_Rollout_from_Bench', 'Dead_Bug', 'Pallof_Press', 'Plank', 'Side_Bridge', 'Spider_Crawl', 'Suspended_Fallout');
update public.exercises set pattern = 'elbow_extension' where user_id is null and id in (
  'Band_Skull_Crusher', 'Bench_Dips', 'Body-Up', 'Body_Tricep_Press', 'Cable_Incline_Triceps_Extension', 'Cable_Lying_Triceps_Extension', 'Cable_One_Arm_Tricep_Extension', 'Cable_Rope_Overhead_Triceps_Extension', 'Chain_Handle_Extension', 'Decline_Close-Grip_Bench_To_Skull_Crusher', 'Decline_Dumbbell_Triceps_Extension', 'Decline_EZ_Bar_Triceps_Extension', 'Dips_-_Triceps_Version', 'Dumbbell_One-Arm_Triceps_Extension', 'Dumbbell_Tricep_Extension_-Pronated_Grip', 'EZ-Bar_Skullcrusher', 'Incline_Barbell_Triceps_Extension', 'JM_Press', 'Kettlebell_Overhead_Triceps_Extension', 'Kneeling_Cable_Triceps_Extension', 'Low_Cable_Triceps_Extension', 'Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head', 'Lying_Close-Grip_Barbell_Triceps_Press_To_Chin', 'Lying_Dumbbell_Tricep_Extension', 'Lying_Triceps_Press', 'Machine_Triceps_Extension', 'One_Arm_Pronated_Dumbbell_Triceps_Extension', 'One_Arm_Supinated_Dumbbell_Triceps_Extension', 'Push-Ups_-_Close_Triceps_Position', 'Reverse_Grip_Triceps_Pushdown', 'Reverse_Triceps_Bench_Press', 'Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension', 'Seated_Triceps_Press', 'Sled_Overhead_Triceps_Extension', 'Speed_Band_Overhead_Triceps', 'Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension', 'Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension', 'Standing_Dumbbell_Triceps_Extension', 'Standing_Low-Pulley_One-Arm_Triceps_Extension', 'Standing_One-Arm_Dumbbell_Triceps_Extension', 'Standing_Overhead_Barbell_Triceps_Extension', 'Standing_Towel_Triceps_Extension', 'Tate_Press', 'Tricep_Dumbbell_Kickback', 'Triceps_Overhead_Extension_with_Rope', 'Triceps_Pushdown', 'Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown_-_V-Bar_Attachment', 'Weighted_Bench_Dip');
update public.exercises set pattern = 'elbow_flexion' where user_id is null and id in (
  'Alternate_Hammer_Curl', 'Alternate_Incline_Dumbbell_Curl', 'Barbell_Curl', 'Barbell_Curls_Lying_Against_An_Incline', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Cable_Preacher_Curl', 'Close-Grip_EZ-Bar_Curl_with_Band', 'Close-Grip_EZ_Bar_Curl', 'Close-Grip_Standing_Barbell_Curl', 'Concentration_Curls', 'Cross_Body_Hammer_Curl', 'Drag_Curl', 'Dumbbell_Alternate_Bicep_Curl', 'Dumbbell_Bicep_Curl', 'Dumbbell_Prone_Incline_Curl', 'EZ-Bar_Curl', 'Flexor_Incline_Dumbbell_Curls', 'Hammer_Curls', 'High_Cable_Curls', 'Incline_Dumbbell_Curl', 'Incline_Hammer_Curls', 'Incline_Inner_Biceps_Curl', 'Lying_Cable_Curl', 'Lying_Close-Grip_Bar_Curl_On_High_Pulley', 'Lying_High_Bench_Barbell_Curl', 'Lying_Supine_Dumbbell_Curl', 'Machine_Bicep_Curl', 'Machine_Preacher_Curls', 'One_Arm_Dumbbell_Preacher_Curl', 'Overhead_Cable_Curl', 'Preacher_Curl', 'Preacher_Hammer_Dumbbell_Curl', 'Reverse_Barbell_Curl', 'Reverse_Barbell_Preacher_Curls', 'Reverse_Cable_Curl', 'Reverse_Plate_Curls', 'Seated_Close-Grip_Concentration_Barbell_Curl', 'Seated_Dumbbell_Curl', 'Seated_Dumbbell_Inner_Biceps_Curl', 'Spider_Curl', 'Standing_Biceps_Cable_Curl', 'Standing_Concentration_Curl', 'Standing_Dumbbell_Reverse_Curl', 'Standing_Inner-Biceps_Curl', 'Standing_One-Arm_Cable_Curl', 'Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench', 'Two-Arm_Dumbbell_Preacher_Curl', 'Wide-Grip_Standing_Barbell_Curl', 'Zottman_Curl', 'Zottman_Preacher_Curl');
update public.exercises set pattern = 'hinge' where user_id is null and id in (
  'Axle_Deadlift', 'Band_Good_Morning', 'Barbell_Deadlift', 'Cable_Deadlifts', 'Deadlift_with_Bands', 'Deadlift_with_Chains', 'Deficit_Deadlift', 'Good_Morning', 'Good_Morning_off_Pins', 'Hanging_Bar_Good_Morning', 'Hyperextensions_Back_Extensions', 'Hyperextensions_With_No_Hyperextension_Bench', 'Kettlebell_One-Legged_Deadlift', 'Leverage_Deadlift', 'One-Arm_Kettlebell_Swings', 'One-Arm_Side_Deadlift', 'Rack_Pull_with_Bands', 'Rack_Pulls', 'Reverse_Band_Deadlift', 'Reverse_Band_Sumo_Deadlift', 'Rickshaw_Deadlift', 'Romanian_Deadlift', 'Romanian_Deadlift_from_Deficit', 'Seated_Good_Mornings', 'Smith_Machine_Stiff-Legged_Deadlift', 'Stiff-Legged_Barbell_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Stiff_Leg_Barbell_Good_Morning', 'Sumo_Deadlift', 'Sumo_Deadlift_with_Bands', 'Sumo_Deadlift_with_Chains', 'Trap_Bar_Deadlift', 'Weighted_Ball_Hyperextension', 'Wide_Stance_Stiff_Legs');
update public.exercises set pattern = 'hip_abduction' where user_id is null and id in (
  'Monster_Walk', 'Thigh_Abductor');
update public.exercises set pattern = 'hip_adduction' where user_id is null and id in (
  'Band_Hip_Adductions', 'Cable_Hip_Adduction', 'Thigh_Adductor');
update public.exercises set pattern = 'hip_extension' where user_id is null and id in (
  'Band_Good_Morning_Pull_Through', 'Barbell_Glute_Bridge', 'Barbell_Hip_Thrust', 'Butt_Lift_Bridge', 'Glute_Kickback', 'Hip_Extension_with_Bands', 'Hip_Lift_with_Band', 'Leg_Lift', 'One-Legged_Cable_Kickback', 'Physioball_Hip_Bridge', 'Pull_Through', 'Reverse_Hyperextension', 'Single_Leg_Glute_Bridge', 'Smith_Machine_Hip_Raise');
update public.exercises set pattern = 'horizontal_pull' where user_id is null and id in (
  'Alternating_Kettlebell_Row', 'Alternating_Renegade_Row', 'Bent_Over_Barbell_Row', 'Bent_Over_One-Arm_Long_Bar_Row', 'Bent_Over_Two-Arm_Long_Bar_Row', 'Bent_Over_Two-Dumbbell_Row', 'Bent_Over_Two-Dumbbell_Row_With_Palms_In', 'Bodyweight_Mid_Row', 'Dumbbell_Incline_Row', 'Elevated_Cable_Rows', 'Incline_Bench_Pull', 'Inverted_Row', 'Inverted_Row_with_Straps', 'Leverage_High_Row', 'Leverage_Iso_Row', 'Lying_Cambered_Barbell_Row', 'Lying_T-Bar_Row', 'One-Arm_Dumbbell_Row', 'One-Arm_Kettlebell_Row', 'One-Arm_Long_Bar_Row', 'Reverse_Grip_Bent-Over_Rows', 'Seated_Cable_Rows', 'Seated_One-arm_Cable_Pulley_Rows', 'Shotgun_Row', 'Sled_Row', 'Smith_Machine_Bent_Over_Row', 'Straight_Bar_Bench_Mid_Rows', 'Suspended_Row', 'T-Bar_Row_with_Handle', 'Two-Arm_Kettlebell_Row');
update public.exercises set pattern = 'horizontal_push' where user_id is null and id in (
  'Alternating_Floor_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Guillotine_Bench_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Bench_Press_-_Powerlifting', 'Bench_Press_-_With_Bands', 'Bench_Press_with_Chains', 'Board_Press', 'Cable_Chest_Press', 'Chain_Press', 'Clock_Push-Up', 'Close-Grip_Barbell_Bench_Press', 'Close-Grip_Dumbbell_Press', 'Close-Grip_EZ-Bar_Press', 'Close-Grip_Push-Up_off_of_a_Dumbbell', 'Decline_Barbell_Bench_Press', 'Decline_Dumbbell_Bench_Press', 'Decline_Push-Up', 'Decline_Smith_Press', 'Dip_Machine', 'Dips_-_Chest_Version', 'Dumbbell_Bench_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip', 'Dumbbell_Floor_Press', 'Extended_Range_One-Arm_Kettlebell_Floor_Press', 'Floor_Press', 'Floor_Press_with_Chains', 'Hammer_Grip_Incline_DB_Bench_Press', 'Incline_Cable_Chest_Press', 'Incline_Dumbbell_Bench_With_Palms_Facing_In', 'Incline_Dumbbell_Press', 'Incline_Push-Up', 'Incline_Push-Up_Close-Grip', 'Incline_Push-Up_Medium', 'Incline_Push-Up_Reverse_Grip', 'Incline_Push-Up_Wide', 'Leg-Over_Floor_Press', 'Leverage_Chest_Press', 'Leverage_Decline_Chest_Press', 'Leverage_Incline_Chest_Press', 'Machine_Bench_Press', 'One-Arm_Kettlebell_Floor_Press', 'One_Arm_Dumbbell_Bench_Press', 'One_Arm_Floor_Press', 'Parallel_Bar_Dip', 'Pin_Presses', 'Plyo_Kettlebell_Pushups', 'Push-Up_Wide', 'Push-Ups_With_Feet_Elevated', 'Push-Ups_With_Feet_On_An_Exercise_Ball', 'Push_Up_to_Side_Plank', 'Pushups', 'Pushups_Close_and_Wide_Hand_Positions', 'Reverse_Band_Bench_Press', 'Ring_Dips', 'Seated_Dumbbell_Press', 'Single-Arm_Push-Up', 'Smith_Machine_Bench_Press', 'Smith_Machine_Close-Grip_Bench_Press', 'Smith_Machine_Decline_Press', 'Smith_Machine_Incline_Bench_Press', 'Standing_Cable_Chest_Press', 'Suspended_Push-Up', 'Svend_Press', 'Wide-Grip_Barbell_Bench_Press', 'Wide-Grip_Decline_Barbell_Bench_Press');
update public.exercises set pattern = 'jump' where user_id is null and id in (
  'Alternate_Leg_Diagonal_Bound', 'Backward_Medicine_Ball_Throw', 'Bench_Jump', 'Bench_Sprint', 'Box_Jump_Multiple_Response', 'Box_Skip', 'Carioca_Quick_Step', 'Catch_and_Overhead_Throw', 'Chest_Push_from_3_point_stance', 'Chest_Push_multiple_response', 'Chest_Push_single_response', 'Chest_Push_with_Run_Release', 'Depth_Jump_Leap', 'Double_Leg_Butt_Kick', 'Drop_Push', 'Dumbbell_Seated_Box_Jump', 'Fast_Skipping', 'Front_Box_Jump', 'Front_Cone_Hops_or_hurdle_hops', 'Heavy_Bag_Thrust', 'Hurdle_Hops', 'Incline_Push-Up_Depth_Jump', 'Isometric_Chest_Squeezes', 'Knee_Tuck_Jump', 'Kneeling_Arm_Drill', 'Lateral_Bound', 'Lateral_Box_Jump', 'Lateral_Cone_Hops', 'Linear_3-Part_Start_Technique', 'Linear_Acceleration_Wall_Drill', 'Linear_Depth_Jump', 'Medicine_Ball_Chest_Pass', 'Medicine_Ball_Full_Twist', 'Medicine_Ball_Scoop_Throw', 'Mountain_Climbers', 'Moving_Claw_Series', 'Overhead_Slam', 'Plyo_Push-up', 'Quick_Leap', 'Return_Push_from_Stance', 'Rocket_Jump', 'Scissors_Jump', 'Side_Hop-Sprint', 'Side_Standing_Long_Jump', 'Side_to_Side_Box_Shuffle', 'Single-Cone_Sprint_Drill', 'Single-Leg_Hop_Progression', 'Single-Leg_Lateral_Hop', 'Single-Leg_Stride_Jump', 'Single_Leg_Butt_Kick', 'Single_Leg_Push-off', 'Sledgehammer_Swings', 'Split_Jump', 'Standing_Long_Jump', 'Standing_Two-Arm_Overhead_Throw', 'Star_Jump', 'Stride_Jump_Crossover', 'Supine_Chest_Throw', 'Supine_One-Arm_Overhead_Throw', 'Supine_Two-Arm_Overhead_Throw', 'Vertical_Swing');
update public.exercises set pattern = 'knee_extension' where user_id is null and id in (
  'Leg_Extensions', 'Single-Leg_Leg_Extension', 'Weighted_Sissy_Squat');
update public.exercises set pattern = 'knee_flexion' where user_id is null and id in (
  'Ball_Leg_Curl', 'Floor_Glute-Ham_Raise', 'Glute_Ham_Raise', 'Lying_Leg_Curls', 'Natural_Glute_Ham_Raise', 'Platform_Hamstring_Slides', 'Prone_Manual_Hamstring', 'Seated_Band_Hamstring_Curl', 'Seated_Leg_Curl', 'Standing_Leg_Curl');
update public.exercises set pattern = 'lunge' where user_id is null and id in (
  'Barbell_Lunge', 'Barbell_Side_Split_Squat', 'Barbell_Step_Ups', 'Barbell_Walking_Lunge', 'Bodyweight_Walking_Lunge', 'Dumbbell_Lunges', 'Dumbbell_Rear_Lunge', 'Dumbbell_Step_Ups', 'Elevated_Back_Lunge', 'Lunge_Pass_Through', 'Lunge_Sprint', 'Smith_Single-Leg_Split_Squat', 'Split_Squat_with_Dumbbells', 'Step-up_with_Knee_Raise', 'Suspended_Split_Squat');
update public.exercises set pattern = 'mobility' where user_id is null and id in (
  '90_90_Hamstring', 'Adductor', 'Adductor_Groin', 'All_Fours_Quad_Stretch', 'Ankle_Circles', 'Ankle_On_The_Knee', 'Anterior_Tibialis-SMR', 'Arm_Circles', 'Behind_Head_Chest_Stretch', 'Brachialis-SMR', 'Calf_Stretch_Elbows_Against_Wall', 'Calf_Stretch_Hands_Against_Wall', 'Calves-SMR', 'Cat_Stretch', 'Chair_Leg_Extended_Stretch', 'Chair_Lower_Back_Stretch', 'Chair_Upper_Body_Stretch', 'Chest_And_Front_Of_Shoulder_Stretch', 'Chest_Stretch_on_Stability_Ball', 'Childs_Pose', 'Chin_To_Chest_Stretch', 'Crossover_Reverse_Lunge', 'Dancers_Stretch', 'Dynamic_Back_Stretch', 'Dynamic_Chest_Stretch', 'Elbow_Circles', 'Elbows_Back', 'Foot-SMR', 'Frog_Hops', 'Front_Leg_Raises', 'Groin_and_Back_Stretch', 'Groiners', 'Hamstring-SMR', 'Hamstring_Stretch', 'Hip_Circles_prone', 'Hug_A_Ball', 'Hug_Knees_To_Chest', 'IT_Band_and_Glute_Stretch', 'Iliotibial_Tract-SMR', 'Inchworm', 'Intermediate_Groin_Stretch', 'Intermediate_Hip_Flexor_and_Quad_Stretch', 'Iron_Crosses_stretch', 'Knee_Across_The_Body', 'Knee_Circles', 'Kneeling_Forearm_Stretch', 'Kneeling_Hip_Flexor', 'Latissimus_Dorsi-SMR', 'Leg-Up_Hamstring_Stretch', 'Looking_At_Ceiling', 'Lower_Back-SMR', 'Lower_Back_Curl', 'Lying_Bent_Leg_Groin', 'Lying_Crossover', 'Lying_Glute', 'Lying_Hamstring', 'Lying_Prone_Quadriceps', 'Middle_Back_Stretch', 'Neck-SMR', 'On-Your-Back_Quad_Stretch', 'On_Your_Side_Quad_Stretch', 'One_Arm_Against_Wall', 'One_Half_Locust', 'One_Handed_Hang', 'One_Knee_To_Chest', 'Overhead_Lat', 'Overhead_Stretch', 'Overhead_Triceps', 'Pelvic_Tilt_Into_Bridge', 'Peroneals-SMR', 'Peroneals_Stretch', 'Piriformis-SMR', 'Posterior_Tibialis_Stretch', 'Pyramid', 'Quad_Stretch', 'Quadriceps-SMR', 'Rear_Leg_Raises', 'Rhomboids-SMR', 'Round_The_World_Shoulder_Stretch', 'Runners_Stretch', 'Scissor_Kick', 'Seated_Biceps', 'Seated_Calf_Stretch', 'Seated_Floor_Hamstring_Stretch', 'Seated_Front_Deltoid', 'Seated_Glute', 'Seated_Hamstring', 'Seated_Hamstring_and_Calf_Stretch', 'Seated_Overhead_Stretch', 'Shoulder_Circles', 'Shoulder_Raise', 'Shoulder_Stretch', 'Side-Lying_Floor_Stretch', 'Side_Leg_Raises', 'Side_Lying_Groin_Stretch', 'Side_Neck_Stretch', 'Side_Wrist_Pull', 'Sit_Squats', 'Spinal_Stretch', 'Split_Squats', 'Standing_Biceps_Stretch', 'Standing_Elevated_Quad_Stretch', 'Standing_Gastrocnemius_Calf_Stretch', 'Standing_Hamstring_and_Calf_Stretch', 'Standing_Hip_Circles', 'Standing_Hip_Flexors', 'Standing_Lateral_Stretch', 'Standing_Pelvic_Tilt', 'Standing_Soleus_And_Achilles_Stretch', 'Standing_Toe_Touches', 'Stomach_Vacuum', 'Superman', 'The_Straddle', 'Toe_Touchers', 'Torso_Rotation', 'Tricep_Side_Stretch', 'Triceps_Stretch', 'Upper_Back-Leg_Grab', 'Upper_Back_Stretch', 'Upward_Stretch', 'Windmills', 'Worlds_Greatest_Stretch', 'Wrist_Circles');
update public.exercises set pattern = 'neck' where user_id is null and id in (
  'Isometric_Neck_Exercise_-_Front_And_Back', 'Isometric_Neck_Exercise_-_Sides', 'Low_Pulley_Row_To_Neck', 'Lying_Face_Down_Plate_Neck_Resistance', 'Lying_Face_Up_Plate_Neck_Resistance', 'Neck_Press', 'Push_Press_-_Behind_the_Neck', 'Seated_Head_Harness_Neck_Resistance', 'Standing_Barbell_Press_Behind_Neck', 'Wide-Grip_Pulldown_Behind_The_Neck');
update public.exercises set pattern = 'olympic' where user_id is null and id in (
  'Alternating_Hang_Clean', 'Bottoms-Up_Clean_From_The_Hang_Position', 'Clean', 'Clean_Deadlift', 'Clean_Pull', 'Clean_Shrug', 'Clean_and_Jerk', 'Clean_and_Press', 'Clean_from_Blocks', 'Double_Kettlebell_Alternating_Hang_Clean', 'Double_Kettlebell_Jerk', 'Double_Kettlebell_Snatch', 'Dumbbell_Clean', 'Hang_Clean', 'Hang_Clean_-_Below_the_Knees', 'Hang_Snatch', 'Hang_Snatch_-_Below_Knees', 'Heaving_Snatch_Balance', 'Jerk_Balance', 'Jerk_Dip_Squat', 'Kettlebell_Dead_Clean', 'Kettlebell_Hang_Clean', 'Kettlebell_Sumo_High_Pull', 'Muscle_Snatch', 'One-Arm_Kettlebell_Clean', 'One-Arm_Kettlebell_Clean_and_Jerk', 'One-Arm_Kettlebell_Jerk', 'One-Arm_Kettlebell_Snatch', 'One-Arm_Kettlebell_Split_Jerk', 'One-Arm_Kettlebell_Split_Snatch', 'One-Arm_Open_Palm_Kettlebell_Clean', 'Open_Palm_Kettlebell_Clean', 'Power_Clean', 'Power_Clean_from_Blocks', 'Power_Jerk', 'Power_Snatch', 'Power_Snatch_from_Blocks', 'Rack_Delivery', 'Smith_Machine_Hang_Power_Clean', 'Snatch', 'Snatch_Balance', 'Snatch_Deadlift', 'Snatch_Pull', 'Snatch_Shrug', 'Snatch_from_Blocks', 'Split_Clean', 'Split_Jerk', 'Split_Snatch', 'Squat_Jerk', 'Two-Arm_Kettlebell_Clean', 'Two-Arm_Kettlebell_Jerk');
update public.exercises set pattern = 'other' where user_id is null and id in (
  'Balance_Board', 'Battling_Ropes', 'Downward_Facing_Balance', 'Hip_Flexion_with_Band', 'Kettlebell_Figure_8', 'Kettlebell_Halo', 'Kettlebell_Halo_With_Overhead_Extension', 'Kettlebell_Pass_Between_The_Legs', 'Kettlebell_Pirate_Ships', 'Kettlebell_Turkish_Get-Up_Lunge_style', 'Kettlebell_Turkish_Get-Up_Squat_style', 'London_Bridges', 'One-Arm_Medicine_Ball_Slam');
update public.exercises set pattern = 'rear_delt' where user_id is null and id in (
  'Anti-Gravity_Press', 'Back_Flyes_-_With_Bands', 'Band_Pull_Apart', 'Barbell_Rear_Delt_Row', 'Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench', 'Cable_Internal_Rotation', 'Cable_Rear_Delt_Fly', 'Cable_Rope_Rear-Delt_Rows', 'External_Rotation', 'External_Rotation_with_Band', 'External_Rotation_with_Cable', 'Face_Pull', 'Internal_Rotation_with_Band', 'Lying_Rear_Delt_Raise', 'Reverse_Flyes', 'Reverse_Flyes_With_External_Rotation', 'Reverse_Machine_Flyes', 'Seated_Bent-Over_Rear_Delt_Raise', 'Sled_Reverse_Flye');
update public.exercises set pattern = 'shoulder_raise' where user_id is null and id in (
  'Alternating_Deltoid_Raise', 'Barbell_Incline_Shoulder_Raise', 'Bent_Over_Low-Pulley_Side_Lateral', 'Cable_Iron_Cross', 'Cable_Seated_Lateral_Raise', 'Car_Drivers', 'Crucifix', 'Dumbbell_Incline_Shoulder_Raise', 'Dumbbell_Lying_One-Arm_Rear_Lateral_Raise', 'Dumbbell_Lying_Rear_Lateral_Raise', 'Dumbbell_One-Arm_Upright_Row', 'Dumbbell_Raise', 'Dumbbell_Scaption', 'Front_Cable_Raise', 'Front_Dumbbell_Raise', 'Front_Incline_Dumbbell_Raise', 'Front_Plate_Raise', 'Front_Raise_And_Pullover', 'Front_Two-Dumbbell_Raise', 'Iron_Cross', 'Lateral_Raise_-_With_Bands', 'Lying_One-Arm_Lateral_Raise', 'One-Arm_Incline_Lateral_Raise', 'One-Arm_Side_Laterals', 'Power_Partials', 'Seated_Side_Lateral_Raise', 'Side_Lateral_Raise', 'Side_Laterals_to_Front_Raise', 'Single_Dumbbell_Raise', 'Smith_Incline_Shoulder_Raise', 'Smith_Machine_One-Arm_Upright_Row', 'Smith_Machine_Upright_Row', 'Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head', 'Standing_Dumbbell_Upright_Row', 'Standing_Front_Barbell_Raise_Over_Head', 'Standing_Low-Pulley_Deltoid_Raise', 'Upright_Barbell_Row', 'Upright_Cable_Row', 'Upright_Row_-_With_Bands');
update public.exercises set pattern = 'shrug' where user_id is null and id in (
  'Barbell_Shrug', 'Barbell_Shrug_Behind_The_Back', 'Cable_Shrugs', 'Calf-Machine_Shoulder_Shrug', 'Dumbbell_Shrug', 'Leverage_Shrug', 'Middle_Back_Shrug', 'Smith_Machine_Behind_the_Back_Shrug');
update public.exercises set pattern = 'squat' where user_id is null and id in (
  'Barbell_Full_Squat', 'Barbell_Hack_Squat', 'Barbell_Squat', 'Barbell_Squat_To_A_Bench', 'Bodyweight_Squat', 'Box_Squat', 'Box_Squat_with_Bands', 'Box_Squat_with_Chains', 'Chair_Squat', 'Dumbbell_Squat', 'Dumbbell_Squat_To_A_Bench', 'Frankenstein_Squat', 'Freehand_Jump_Squat', 'Front_Barbell_Squat', 'Front_Barbell_Squat_To_A_Bench', 'Front_Squat_Clean_Grip', 'Front_Squats_With_Two_Kettlebells', 'Goblet_Squat', 'Hack_Squat', 'Jefferson_Squats', 'Kettlebell_Pistol_Squat', 'Kettlebell_Thruster', 'Kneeling_Jump_Squat', 'Kneeling_Squat', 'Leg_Press', 'Lying_Machine_Squat', 'Narrow_Stance_Hack_Squats', 'Narrow_Stance_Leg_Press', 'Narrow_Stance_Squats', 'Olympic_Squat', 'One-Arm_Overhead_Kettlebell_Squats', 'One_Leg_Barbell_Squat', 'Overhead_Squat', 'Plie_Dumbbell_Squat', 'Reverse_Band_Box_Squat', 'Reverse_Band_Power_Squat', 'Single-Leg_High_Box_Squat', 'Smith_Machine_Leg_Press', 'Smith_Machine_Pistol_Squat', 'Smith_Machine_Squat', 'Speed_Box_Squat', 'Speed_Squats', 'Squat_with_Bands', 'Squat_with_Chains', 'Squat_with_Plate_Movers', 'Squats_-_With_Bands', 'Weighted_Jump_Squat', 'Weighted_Squat', 'Wide_Stance_Barbell_Squat', 'Zercher_Squats');
update public.exercises set pattern = 'vertical_pull' where user_id is null and id in (
  'Band_Assisted_Pull-Up', 'Bent-Arm_Barbell_Pullover', 'Bent-Arm_Dumbbell_Pullover', 'Cable_Incline_Pushdown', 'Chin-Up', 'Close-Grip_Front_Lat_Pulldown', 'Full_Range-Of-Motion_Lat_Pulldown', 'Gironda_Sternum_Chins', 'Kipping_Muscle_Up', 'Kneeling_High_Pulley_Row', 'Kneeling_Single-Arm_High_Pulley_Row', 'Mixed_Grip_Chin', 'Muscle_Up', 'One_Arm_Chin-Up', 'One_Arm_Lat_Pulldown', 'Pullups', 'Rocky_Pull-Ups_Pulldowns', 'Rope_Climb', 'Rope_Straight-Arm_Pulldown', 'Scapular_Pull-Up', 'Side_To_Side_Chins', 'Straight-Arm_Dumbbell_Pullover', 'Straight-Arm_Pulldown', 'Underhand_Cable_Pulldowns', 'V-Bar_Pulldown', 'V-Bar_Pullup', 'Weighted_Pull_Ups', 'Wide-Grip_Decline_Barbell_Pullover', 'Wide-Grip_Lat_Pulldown', 'Wide-Grip_Rear_Pull-Up');
update public.exercises set pattern = 'vertical_push' where user_id is null and id in (
  'Alternating_Cable_Shoulder_Press', 'Alternating_Kettlebell_Press', 'Arnold_Dumbbell_Press', 'Barbell_Shoulder_Press', 'Bent_Press', 'Bradford_Rocky_Presses', 'Cable_Shoulder_Press', 'Circus_Bell', 'Cuban_Press', 'Double_Kettlebell_Push_Press', 'Dumbbell_One-Arm_Shoulder_Press', 'Dumbbell_Shoulder_Press', 'Handstand_Push-Ups', 'Kettlebell_Arnold_Press', 'Kettlebell_Seated_Press', 'Kettlebell_Seesaw_Press', 'Landmine_Linear_Jammer', 'Leverage_Shoulder_Press', 'Machine_Shoulder_Military_Press', 'One-Arm_Kettlebell_Military_Press_To_The_Side', 'One-Arm_Kettlebell_Para_Press', 'One-Arm_Kettlebell_Push_Press', 'Push_Press', 'Seated_Barbell_Military_Press', 'Seated_Cable_Shoulder_Press', 'See-Saw_Press_Alternating_Side_Press', 'Shoulder_Press_-_With_Bands', 'Single-Arm_Linear_Jammer', 'Smith_Machine_Overhead_Shoulder_Press', 'Standing_Alternating_Dumbbell_Press', 'Standing_Bradford_Press', 'Standing_Dumbbell_Press', 'Standing_Military_Press', 'Standing_Palm-In_One-Arm_Dumbbell_Press', 'Standing_Palms-In_Dumbbell_Press', 'Two-Arm_Kettlebell_Military_Press');
update public.exercises set pattern = 'wrist' where user_id is null and id in (
  'Cable_Wrist_Curl', 'Dumbbell_Lying_Pronation', 'Dumbbell_Lying_Supination', 'Finger_Curls', 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench', 'Palms-Down_Wrist_Curl_Over_A_Bench', 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench', 'Plate_Pinch', 'Seated_Dumbbell_Palms-Down_Wrist_Curl', 'Seated_Dumbbell_Palms-Up_Wrist_Curl', 'Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl', 'Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl', 'Seated_Palm-Up_Barbell_Wrist_Curl', 'Seated_Palms-Down_Barbell_Wrist_Curl', 'Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl', 'Standing_Olympic_Plate_Hand_Squeeze', 'Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl', 'Wrist_Roller', 'Wrist_Rotations_with_Straight_Bar');

-- Frog hops moved from stretching to plyometrics above.
update public.exercises set pattern = 'jump' where user_id is null and id = 'Frog_Hops';
