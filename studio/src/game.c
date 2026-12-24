// Star Catch • PixelOne homebrew. GBA mode 4, 240 x 160 indexed pixels.
#define PB_MARKER "GBXSC002"
#define PB_DEFAULTS 3,100,25,36,100,0,0,[124]=5
#include "runtime.h"
#include "../../sdk/blocks.h"
static int score,level,lives,ship,vx,shield,spawn,combo,burst,fx,fy,fc;
typedef struct {int x,y,speed,kind;} Drop;
static Drop drops[12];
static int percent(int x){return (x*5243)>>19;}
static void star(int x,int y){
 static const u8 w[]={0,1,1,2,6,5,4,3,3,4,4,0};
 for(int i=0;i<11;i++)line(x-w[i],y+i-6,1+2*w[i],i<7?CYAN:AQUA);
 line(x-2,y+3,5,AQUA);line(x-1,y+4,3,SHADOW);
 sparkle(x,y-1,WHITE);
}
static void rock(int x,int y){
 for(int i=0;i<3;i++)line(x-3+i*3,y-7-((clock+i*5)&3),2,ORANGE);
 for(int i=-6;i<=6;i++){
  int w=6-(abs1(i)>3?abs1(i)-3:0);
  line(x-w,y+i,2*w+1,i<0?ORANGE:RED);
  if(abs1(i)<5)line(x-w+2,y+i,2*w-3,RED);
 }
 for(int i=-2;i<=2;i++){line(x+i-1,y+i,2,CREAM);line(x-i-1,y+i,2,CREAM);}
}
static void craft(int x,int y,int fast){
 for(int d=-1;d<=1;d+=2){
  int a=x+5*d;
  box(a-1,y+4,3,3+(frames&3)+fast*3,ORANGE);
  line(a-1,y+5,3,GOLD);box(a,y+6,1,2+fast*3,CREAM);
 }
 if(config[6]){
  static const u8 ink[]={0,WHITE,ICE,AQUA,BLUE,RED,GOLD,VIOLET};
  for(int j=0;j<9;j++)for(int k=0;k<13;k++){
   int c=config[7+j*13+k]&7;
   if(c)box(x-13+2*k,y-11+2*j,2,2,ink[c]);
  }
  return;
 }
 for(int i=0;i<12;i++){
  int w=2+i;
  line(x-w,y+i-7,2*w+1,i<8?WHITE:ICE);
  if(i>=4){line(x-w,y+i-7,3,RED);line(x+w-2,y+i-7,3,RED);}
 }
 line(x-8,y+4,17,BLUE);box(x-3,y-3,7,5,OCEAN);box(x-2,y-4,5,4,AQUA);line(x-2,y-3,3,WHITE);
 line(x-2,y+3,5,VIOLET);dot(x,y+2,GOLD);
}
static void reset(void){
 for(int i=0;i<12;i++) drops[i].kind=0;
 mode=PLAY;score=0;lives=config[0];level=1;shield=0;clock=spawn=burst=combo=vx=0;ship=120<<4;start_blocks(&lives);
}
#include "make.h"
int points(int streak,int threshold){return streak>=threshold?20:10;}
static void tick(int keys,int pressed){
 if(mode==MAKE){edit(pressed);return;}
 if(mode==PAUSE&&(pressed&A)){begin_edit();return;}
 if(mode==INTRO||mode==OVER){ if(pressed&(A|START))reset();return; }
 if(pressed&START){mode=mode==PLAY?PAUSE:PLAY;return;}
 if(mode!=PLAY)return;
 clock++;update_blocks();if(shield>0)shield--;if(burst>0)burst--;
 int dir=!!(keys&RIGHT)-!!(keys&LEFT);
 int goal=dir*percent(((keys&B)?72:44)*config[1]);
 if(turbo)goal+=goal/2;
 vx+=(goal-vx)/2;ship+=vx;
 if(ship<14*16)ship=14*16;
 if(ship>226*16)ship=226*16;
 if(--spawn<=0){
  spawn=config[3]+3-level*3;if(spawn<14)spawn=14;
  for(int i=0;i<12;i++)if(!drops[i].kind){
   Drop *p=drops+i;p->x=clock==1?120:10+((rnd()*220)>>16);p->y=8*16;
   p->speed=percent((14+level*2+(rnd()&7))*config[4]);p->kind=clock>60 && (rnd()*100>>16)<config[2]?2:1;
   break;
  }
 }
 for(int i=0;i<12;i++){
  Drop *p=drops+i;if(!p->kind)continue;
  p->y+=p->speed;int y=p->y>>4;
  if(y>=126&&y<=141&&abs1(p->x-(ship>>4))<16){
   if(p->kind==1){
    combo++;score+=points(combo,config[124]);if(score>99990)score=99990;
    if(score>record)record=score;
    if(level<10&&score>=100*level)level++;
    fc=CYAN;dispatch(ON_SUCCESS,combo,&lives);
   }else if(!shield){lives--;combo=0;shield=75;fc=RED;dispatch(ON_DAMAGE,combo,&lives);}
   else{p->kind=0;continue;}
   burst=16;fx=p->x;fy=y;p->kind=0;
   if(lives<=0){mode=OVER;return;}
  }else if(y>167){if(p->kind==1){dispatch(ON_SPECIAL,combo,&lives);combo=0;}p->kind=0;}
 }
}
static void render(int keys){
 background();
 if(mode==MAKE){make_panel();return;}
 if(mode==INTRO){
  craft(120,19+((frames>>4)&1),1);
  label(t_title,121,38,INK);label(t_title,120,36,WHITE);
  line(71,65,44,VIOLET);line(126,65,44,VIOLET);sparkle(120,65,GOLD);
  star(58,82);label(t_catch,87,76,ICE);rock(136,82);label(t_avoid,164,76,CREAM);
  prompt(t_start,99);box(67,130,106,18,INK);label(t_hint,120,133,WHITE);
  return;
 }
 for(int i=0;i<12;i++)if(drops[i].kind){
  int x=drops[i].x,y=drops[i].y>>4;
  if(drops[i].kind==1)star(x,y);else rock(x,y);
 }
 if(burst){
  int d=19-burst;
  for(int s=-1;s<=1;s+=2){sparkle(fx+s*d,fy-d,fc);sparkle(fx+s*(d+3),fy+3,fc);}
 }
 if(!shield||(shield&4))craft(ship>>4,134,!!(keys&B));
 if(shield>60){line(0,158,240,RED);line(0,18,240,RED);}
 box(0,0,240,17,INK);line(0,17,240,BLUE);
 star(12,9);number(23,4,score,5,WHITE);
 line(95,6,3,ICE);line(95,9,3,ICE);box(95,5,2,8,ICE);line(95,12,6,ICE);
 for(int j=0;j<8;j++){dot(103+(j>>2),5+j,ICE);dot(108-(j>>2),5+j,ICE);}line(105,12,2,ICE);
 number(113,4,level,2,ICE);
 for(int i=0;i<config[0];i++)heart(222-(config[0]-1-i)*12,i<lives?RED:BLUE);
 for(int i=0;i<config[124];i++)box(141+i*6,8,4,3,combo>i?GOLD:BLUE);
 draw_blocks(ship>>4,132);
 if(mode==PAUSE||mode==OVER)overlay(mode==PAUSE?t_pause:t_over);
}
#include "platform.h"
