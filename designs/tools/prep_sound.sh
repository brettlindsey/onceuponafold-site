#!/bin/bash
# Short clips from the live app's own recordings, small enough for a web page. usage: prep_sound.sh <app checkout>
A="$1/OnceUponAFold"; O="$(cd "$(dirname "$0")/.." && pwd)/assets/snd"; mkdir -p "$O"
enc(){ ffmpeg -v error -y -i "$1" -ac 1 -ar 44100 -b:a "${3:-80k}" "$O/$2.mp3" & }
v(){ enc "$A/Voices/$1.mp3" "$2"; }
s(){ enc "$A/Sounds/$1.wav" "$2"; }
v tlp_en_5_3 wolf-blow; v tlp_en_5_4 whoosh-away; v tlp_en_8_1 wolf-brrr; v tlp_en_9_1 wolf-house; v tlp_en_1_1 mother-pig; v tlp_en_4_3 pig-home
v jab_en_2_1 bean-man; v jab_en_4_1 jack-climb; v jab_en_6_1 giant-bath; v jab_en_8_5 giant-peace
v gol_en_3_5 goldi-five; v gol_en_3_1 goldi-hot; v gol_en_6_7 baby-bear; v gol_en_2_1 goldi-hello
v red_en_6_2 wolf-cookies; v red_en_7_3 grandma-nightie; v red_en_8_1 wolf-cookie
v gbm_en_2_0 ginger-run; v gbm_en_7_3 ginger-smile
v bgg_en_3_1 troll-who; v bgg_en_3_3 troll-nap; v bgg_en_5_2 goat-sorry; v bgg_en_4_4 troll-goat
wait
v pea_en_7_4 princess-boulder; v pea_en_4_2 queen-that; v pea_en_8_4 princess-nap; v pea_en_5_3 queen-ceiling
v tah_en_3_1 hare-sleep; v tah_en_5_3 hare-nap; v tah_en_7_1 hare-hours
v neem_en_4_2 kabir-five; v neem_en_11_0 papa-star; v neem_en_1_3 kabir-sleepy; v neem_en_10_1 papa-none; v neem_en_1_0 neem-open
v cupcake_en_2_2 teta-never; v cupcake_en_2_4 hen-bawk
for l in en es fr de ja; do v hello_$l hello-$l; v tlp_${l}_1_0 once-$l; done
wait
for x in page_turn book_open book_close wolf_huff wolf_puff wind_whoosh beanstalk_grow door_knock door_creak mattress_flump rock_hop zoom_dash chair_crack paper_rustle pencil_scribble sparkle chime pop_mid pop_high gold_ting boing cow_moo hen_cluck goat_bleat pig_oink troll_snore meadow_cheer cookie_crunch bear_grumble shelf_books sticks_crack river_lap soft_thud; do s $x ${x//_/-}; done
wait
enc "$A/Sounds/music_night.m4a" music-night 64k; enc "$A/Sounds/music_day.m4a" music-day 64k; enc "$A/Sounds/gbm_theme.m4a" run-theme 64k; enc "$A/Sounds/tlp_lullaby.m4a" lullaby 64k
wait; ls "$O" | wc -l; du -sh "$O"
