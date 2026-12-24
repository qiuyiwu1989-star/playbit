// Portable, deterministic bridge rules. One step per frame at 60 Hz.
#ifndef PLAYBIT_BRIDGE_H
#define PLAYBIT_BRIDGE_H
enum { SHADE, LIGHT, WORD };
enum { WAITING, OPEN, FALLING, WON, LOST };
typedef struct {
 int lives, speed, threshold, grace, trigger, goal;
} BridgeRules;
typedef struct {
 int x16, lives, crossed, light, remaining, phase, delay;
} Bridge;
typedef struct {
 int direction, light, answer; // direction -1..1, light 0..100, answer -1 wrong, 0 none, 1 correct
} BridgeInput;
static inline int bridge_match(int trigger,int threshold,int light,int answer){
 if(trigger==WORD)return answer==1;
 return trigger==SHADE?light<=threshold:light>=threshold;
}
static inline void bridge_round(Bridge *b,BridgeRules r){
 b->x16=26*16;b->light=r.trigger==LIGHT?0:100;
 b->remaining=b->delay=0;b->phase=WAITING;
}
static inline void bridge_start(Bridge *b,BridgeRules r){
 b->crossed=0;b->lives=r.lives;bridge_round(b,r);
}
static inline void bridge_step(Bridge *b,BridgeRules r,BridgeInput in){
 if(b->phase==WON||b->phase==LOST)return;
 if(b->phase==FALLING){
  if(--b->delay==0){
   if(b->lives)bridge_round(b,r);else b->phase=LOST;
  }
  return;
 }
 b->light=in.light<0?0:in.light>100?100:in.light;
 int wrong=r.trigger==WORD&&b->phase==WAITING&&in.answer<0;
 if(bridge_match(r.trigger,r.threshold,b->light,in.answer)){
  b->phase=OPEN;b->remaining=r.grace;
 }else if(r.trigger!=WORD){
  if(b->remaining>0)b->remaining--;else b->phase=WAITING;
 }
 b->x16+=in.direction*r.speed;
 if(b->x16<12*16)b->x16=12*16;
 if(wrong||(b->phase!=OPEN&&b->x16>=60*16&&b->x16<180*16)){
  b->phase=FALLING;b->delay=40;b->lives--;return;
 }
 if(b->x16>=213*16){
  if(++b->crossed==r.goal)b->phase=WON;
  else bridge_round(b,r);
 }
}
#endif
