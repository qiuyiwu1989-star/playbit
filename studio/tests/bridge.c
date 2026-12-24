#include <assert.h>
#include <stdio.h>
#define PREVIEW
#include "../src/bridge.c"
static void hit(int key){tick(key,key);tick(0,0);}
static void walk(int n){for(int i=0;i<n;i++)tick(RIGHT,0);}
static void wait_frames(int n){for(int i=0;i<n;i++)tick(0,0);}
int main(void){
 static const u8 defaults[125]={PB_DEFAULTS};
 for(int i=0;i<125;i++)config[i]=defaults[i];
 begin();hit(A);assert(game.phase==WAITING);
 illuminate(40);tick(0,0);assert(game.phase==OPEN);
 illuminate(45);wait_frames(30);assert(game.phase==OPEN);
 tick(0,0);assert(game.phase==WAITING);
 walk(24);assert(game.phase==FALLING&&game.lives==2);
 wait_frames(40);assert(game.phase==WAITING);
 hit(B);walk(126);assert(game.crossed==1&&game.phase==WAITING);
 for(int island=1;island<3;island++){
  hit(B);walk(64);hit(B);walk(62);
 }
 assert(game.phase==WON&&game.crossed==3&&mode==OVER);
 hit(A);hit(START);hit(A);hit(UP);hit(LEFT);hit(A);
 assert(mode==PLAY&&config[124]==2);
 config[4]=LIGHT;reset();illuminate(35);tick(0,0);assert(game.phase==WAITING);
 hit(UP);assert(game.phase==OPEN);hit(B);assert(game.light==100);
 config[4]=WORD;config[124]=5;reset();
 hit(answerKey==A?B:A);assert(game.lives==2&&game.phase==FALLING);wait_frames(40);
 for(int i=0;i<5;i++){
  assert(other>=0&&other<5&&other!=game.crossed);
  hit(answerKey);assert(game.phase==OPEN);walk(126);
 }
 assert(game.crossed==5&&game.phase==WON);
 config[141]=3;reset();
 for(int i=0;i<5;i++){
  assert(bank_size()==3&&bank_index()==i%3);
  const int offset=142+bank_index()*768+128;
  config[offset]=128;config[offset+320]=128;config[offset+480]=64;
  buf=screen;custom_quiz();
  assert((screen[25*120+20]&255)==CREAM);
  assert(((screen[53*120+16]>>8)&255)==(answerKey==A?WHITE:INK));
  assert((screen[53*120+74]&255)==(answerKey==B?WHITE:INK));
  hit(answerKey);walk(126);
 }
 assert(game.phase==WON);
 config[141]=6;assert(!bank_size());config[141]=0;
 config[0]=1;reset();walk(100);assert(game.phase==LOST&&mode==OVER);
 const u8 script[]={ON_SPECIAL,0,BOOST,2,ON_DAMAGE,1,HEAL,1,ON_SUCCESS,6,SPARK,3};
 for(int i=0;i<12;i++)config[125+i]=script[i];
 config[4]=SHADE;reset();walk(25);
 assert(game.lives==1&&game.phase==FALLING&&triggered(1)==1);
 wait_frames(40);hit(B);walk(85);
 assert(triggered(0)==1&&game.crossed==1&&triggered(2)==1&&tint==PINK);
 puts("Bridge: light boundary, grace, respawn, MAKE, words, win and loss passed.");
}
