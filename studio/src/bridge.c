// Lantern courier. The same logic drives the handheld and the live light simulator.
// Quiz bank: count, then five fixed records (128 UTF-8 bytes + 640 bitmap bytes).
#define PB_SIZE (142+5*768)
#define PB_MARKER "PBXBR001"
#define PB_DEFAULTS 3,24,40,30,0,1,0,[124]=3
#include "runtime.h"
#include "../../sdk/blocks.h"
#include "bridge_labels.h"
#include "../../sdk/bridge.h"
static Bridge game;
static int answerKey,other,wind,release;
static BridgeRules rules(void){
 return (BridgeRules){config[0],config[1],config[2],config[3],config[4],config[124]};
}
static void question(void){
 answerKey=(rnd()&1)?A:B;
 other=game.crossed+1+(rnd()&3);if(other>=5)other-=5;
 wind=0;
}
static void reset(void){
 mode=PLAY;clock=0;release=0;bridge_start(&game,rules());question();start_blocks(&game.lives);
}
#define PB_EDIT {0,1,124}
#define PB_LIMITS {{1,5,1,3},{16,40,2,24},{1,5,1,3}}
#define PB_LABELS {t_life,t_pace,t_count}
#include "make.h"
#ifdef PREVIEW
int match(int trigger,int threshold,int light,int answer){return bridge_match(trigger,threshold,light,answer);}
void preview_question(int index){
 if(index<0||index>=5)return;
 reset();
 for(int i=0;i<index;i++){game.crossed++;question();}
}
int ambient(void){return game.light;}
int phase(void){return game.phase;}
int crossings(void){return game.crossed;}
void illuminate(int light){
 if(mode==PLAY&&config[4]!=WORD&&light>=0&&light<=100){game.light=light;wind=0;}
}
#endif
static void tick(int keys,int pressed){
 if(mode==MAKE){edit(pressed);return;}
 if(mode==PAUSE&&(pressed&A)){begin_edit();return;}
 if(mode==INTRO||mode==OVER){if(pressed&(A|START))reset();return;}
 if(pressed&START){mode=mode==PLAY?PAUSE:PLAY;return;}
 if(mode!=PLAY)return;
 clock++;update_blocks();
 int light=game.light,answer=0,prev=game.crossed;
 if(config[4]==WORD){
  if((pressed&(A|B))==A||(pressed&(A|B))==B)answer=(pressed&answerKey)?1:-1;
 }else{
  // Later islands gradually lose the applied shade or light.
  if(prev&&++wind>=14-prev*2){wind=0;light+=config[4]==SHADE?5:-5;}
  if(pressed&B){light=config[4]==SHADE?0:100;wind=0;}
  if(pressed&UP)light+=5;
  if(pressed&DOWN)light-=5;
 }
 int direction=!!(keys&RIGHT)-!!(keys&LEFT);
 if(!direction)release=0;
 int previousPhase=game.phase;
 BridgeRules r=rules();
 if(turbo)r.speed+=r.speed/2;
 bridge_step(&game,r,(BridgeInput){release?0:direction,light,answer});
 if(prev!=game.crossed)dispatch(ON_SUCCESS,game.crossed,&game.lives);
 if(previousPhase!=FALLING&&game.phase==FALLING)dispatch(ON_DAMAGE,game.crossed,&game.lives);
 if(previousPhase!=OPEN&&game.phase==OPEN)dispatch(ON_SPECIAL,game.crossed,&game.lives);
 if(game.phase==FALLING||prev!=game.crossed)release=1;
 if(game.crossed>record)record=game.crossed;
 if(game.phase==WON||game.phase==LOST)mode=OVER;
 else if(prev!=game.crossed)question();
}
static void cliff(int x){
 for(int i=0;i<46;i++){
  int trim=i/2+((i>>2)&3);
  line(x+(x?trim:0),114+i,60-trim,i<6?TEAL:SHADOW);
 }
 for(int i=0;i<5;i++){
  int a=x+6+i*11;
  box(a,116,3,5+(i*7&15),OCEAN);
  box(a+2,109-(i&3),2,4+(i&3),ICE);
 }
 box(x,111,60,4,CYAN);line(x,111,60,WHITE);
}
static void courier(int x,int y,int walking){
 static const u8 ink[]={0,WHITE,ICE,AQUA,BLUE,RED,GOLD,VIOLET};
 static const char *const sprite[]={
  "0000066600000","0000666666000","0006111111600",
  "0001144444100","0001142424100","0551111111100",
  "0055533335500","0000333333000","0000440044000"};
 for(int i=0;i<117;i++){
  int j=(int)((u32)i*5042>>16),k=i-j*13;
  int c=config[6]?config[7+i]&7:sprite[j][k]-'0';
  if(c)box(x-13+2*k,y-18+2*j-(!config[6]&&walking&&j==8&&((frames&8)?k<6:k>6)),2,2,ink[c]);
 }
}
static int bank_size(void){
 return config[4]==WORD&&config[141]>=3&&config[141]<=5?config[141]:0;
}
static int bank_index(void){
 int n=game.crossed,count=bank_size();
 return count&&n>=count?n-count:n;
}
static void text_row(const u8 *bits,int x,int y,int width,int color){
 for(int j=0;j<16;j++)
  for(int k=0;k<width;k++)
   if(bits[(j*width+k)>>3]&(128>>(k&7)))dot(x+k,y+j,color);
}
static void custom_quiz(void){
 const u8 *bits=config+142+768*bank_index()+128;
 box(34,22,172,22,INK);text_row(bits,40,25,160,CREAM);
 for(int i=0;i<2;i++){
  int x=7+i*115;
  box(x,49,111,24,INK);box(x+3,52,18,18,i?VIOLET:RED);
  label(i?t_b:t_a,x+12,56,WHITE);
  text_row(bits+320+(answerKey==(i?B:A)?0:160),x+26,53,80,WHITE);
 }
}
static void quiz(void){
 if(bank_size()){custom_quiz();return;}
 static const u8 *const nouns[]={t_moon,t_tree,t_sun,t_fish,t_water};
 static const u8 *const names[]={t_moon_en,t_tree_en,t_sun_en,t_fish_en,t_water_en};
 int n=game.crossed;
 box(91,23,58,21,INK);label(nouns[n],120,27,CREAM);
 for(int i=0;i<2;i++){
  int x=31+i*91;
  box(x,49,86,23,INK);box(x+3,52,17,17,i?VIOLET:RED);
  label(i?t_b:t_a,x+11,55,WHITE);
  label(names[answerKey==(i?B:A)?n:other],x+52,55,WHITE);
 }
}
static void render(int keys){
 background();
 for(int i=0;i<8;i++)line(((frames>>1)+i*67)&255,143+(i*7&15),11,AQUA);
 cliff(0);cliff(180);
 box(213,82,2,29,CREAM);box(215,83,14,9,RED);box(219,86,5,3,WHITE);
 int intro=mode==INTRO,open=intro||game.phase==OPEN;
 for(int i=0;i<12;i++){
  int x=60+i*10;
  if(open){
   int color=!intro&&game.remaining&&game.remaining<config[3]?ORANGE:GOLD;
   box(x,111,9,6,color);line(x,111,9,CREAM);line(x,117,9,PLUM);
   if(((frames>>3)+i)%8==0)sparkle(x+4,105,WHITE);
  }else line(x+3,113,4,ICE);
 }
 int fall=!intro&&game.phase==FALLING;
 courier(intro?29:game.x16>>4,111+(fall?(40-game.delay)*2:0),!intro&&(keys&(LEFT|RIGHT)));
 if(mode==MAKE){make_panel();return;}
 int t=config[4];
 if(intro){
  box(54,11,132,52,INK);line(54,11,132,GOLD);
  label(t_bridge,120,18,WHITE);if(bank_size())label(t_gate,120,44,ICE);else label(t==WORD?t_quiz:t==LIGHT?t_bright:t_shade,120,44,ICE);
  prompt(t_start,75);
  box(52,129,136,20,INK);if(bank_size()){
   label(t_a,103,134,PINK);label(t_b,137,134,ICE);
   for(int j=0;j<10;j++)dot(123-(j>>1),134+j,WHITE);
  }else label(t==WORD?t_quiz_tip:t==LIGHT?t_bright_tip:t_shade_tip,120,133,CREAM);
  return;
 }
 box(0,0,240,18,INK);
 for(int i=0;i<config[124];i++)box(8+i*11,5,8,8,i<game.crossed?GOLD:BLUE);
 for(int i=0;i<config[0];i++)heart(222-i*12,i<game.lives?RED:BLUE);
 if(bank_size()){
  number(103,4,game.crossed+1,1,CREAM);number(130,4,config[124],1,WHITE);
  for(int j=0;j<10;j++)dot(121-(j>>1),4+j,ICE);
 }else label(t==WORD?t_quiz:t==LIGHT?t_bright:t_shade,120,3,WHITE);
 if(mode==PAUSE||mode==OVER){
  overlay(mode==PAUSE?t_pause:game.phase==WON?t_win:t_over);return;
 }
 draw_blocks(game.x16>>4,100);
 if(fall)prompt(t_miss,51);
 else if(t==WORD&&!open)quiz();
 else{
  if(t!=WORD){
   box(51,27,138,18,INK);box(55,33,100,6,BLUE);
   box(55,33,game.light,6,open?ICE:GOLD);
   box(54+config[2],30,2,12,RED);number(159,31,game.light,3,WHITE);
  }
  prompt(open?t_gate:t==SHADE?t_shade_tip:t_bright_tip,55);
 }
}
#include "platform.h"
