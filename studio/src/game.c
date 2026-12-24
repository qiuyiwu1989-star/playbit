// Star Catch • PixelOne homebrew. GBA mode 4, 240 x 160 indexed pixels.
#include "labels.h"
#include "make_labels.h"
typedef unsigned short u16;
typedef unsigned int u32;
typedef unsigned char u8;
#define REG(a) (*(volatile u16 *)(a))
#define DISP REG(0x4000000)
#define LINE REG(0x4000006)
#define KEYS REG(0x4000130)
static u8 config[125];
#ifdef PREVIEW
static u16 PAL[256], screen[160*120];
#else
// Fixed-size parameter block for ROM export. The editor never changes machine code.
const volatile struct {char magic[8]; u8 data[125];} preset={"GBXSC002",{3,100,25,36,100,0,0,[124]=5}};

#define PAL ((volatile u16 *)0x5000000)
#endif
#define DMA ((volatile u32 *)0x40000d4)
enum { SKY=1,INK=38,BLUE,VIOLET,PINK,ROSE,GOLD,CREAM,WHITE,ICE,CYAN,AQUA,OCEAN,PLUM,RED,ORANGE,SHADOW,TEAL };
enum { INTRO,PLAY,PAUSE,OVER,MAKE };
enum { A=1,B=2,START=8,RIGHT=16,LEFT=32,UP=64,DOWN=128 };
static u16 bg[160*120] __attribute__((aligned(4)));
static volatile u16 *buf;
static u32 seed;
static int mode,score,record,level,lives,ship,vx,shield,clock,spawn,frames,combo,burst,fx,fy,fc;
typedef struct {int x,y,speed,kind;} Drop;
static Drop drops[12];
static int rnd(void){seed=seed*1664525u+1013904223u;return seed>>16;}
static int percent(int x){return (x*5243)>>19;}
static int abs1(int v){return v<0?-v:v;}
static u16 rgb(int r,int g,int b){return (r>>3)|((g>>3)<<5)|((b>>3)<<10);}
static inline void dot(int x,int y,int c){
 if((unsigned)x>=240 || (unsigned)y>=160)return;
 volatile u16 *p=buf+120*y+(x>>1);
 if(x&1)*p=(*p&255)|(c<<8);else *p=(*p&65280)|c;
}
static void line(int x,int y,int w,int c){
 if((unsigned)y>=160)return;
 if(x<0){w+=x;x=0;} if(x+w>240)w=240-x; if(w<=0)return;
 if(x&1){dot(x++,y,c);--w;}
 volatile u16 *p=buf+120*y+(x>>1);
 for(int i=0;i<(w>>1);i++)*p++=c*257;
 if(w&1)dot(x+w-1,y,c);
}
static void box(int x,int y,int w,int h,int c){
 for(int j=0;j<h;j++)line(x,y+j,w,c);
}
static void label(const u8 *p,int x,int y,int c){
 int w=p[0],h=p[1];x-=w>>1;p+=2;
 for(int j=0;j<h;j++,p+=(w+7)>>3)
  for(int i=0;i<w;i++)if(p[i>>3]&(128>>(i&7)))dot(x+i,y+j,c);
}
static const u8 digits[10][5]={{7,5,5,5,7},{2,6,2,2,7},{7,1,7,4,7},{7,1,7,1,7},{5,5,7,1,1},{7,4,7,1,7},{7,4,7,5,7},{7,1,1,1,1},{7,5,7,5,7},{7,5,7,1,7}};
static void number(int x,int y,int val,int n,int c){
 for(int i=n-1;i>=0;i--){
  int q=(int)(((unsigned)val*52429u)>>19);
  int d=val-q*10; val=q;
  for(int j=0;j<5;j++)for(int k=0;k<3;k++)if(digits[d][j]&(4>>k))box(x+i*9+k*2,y+2*j,2,2,c);
 }
}
static void sparkle(int x,int y,int c){
 line(x-2,y,5,c);box(x,y-2,1,5,c);dot(x,y,WHITE);
}
static void scene(void){
 static const u8 colors[][3]={
 {10,13,40},{46,55,127},{113,88,216},{254,102,162},{255,157,151},{255,197,76},{255,244,195},{249,252,255},{160,252,255},{41,231,251},{15,158,224},{29,84,155},{92,43,115},{255,57,84},{255,119,49},{21,27,68},{8,80,109}};
 for(int i=0;i<17;i++)PAL[INK+i]=rgb(colors[i][0],colors[i][1],colors[i][2]);
 buf=bg;
 for(int k=0;k<36;k++)PAL[SKY+k]=rgb(8+(k*k>>3),13+k,42+k*3);
 if(config[5]==1){
  for(int k=0;k<36;k++)PAL[SKY+k]=rgb(5+k,19+k*3,38+k*3);
  PAL[VIOLET]=rgb(25,198,175); PAL[BLUE]=rgb(11,83,98); PAL[OCEAN]=rgb(18,126,134);
  PAL[PLUM]=rgb(22,83,92);PAL[PINK]=rgb(89,251,185);PAL[SHADOW]=rgb(5,49,65);
  PAL[CYAN]=rgb(255,222,91);PAL[AQUA]=rgb(245,148,52);
 }else if(config[5]==2){
  for(int k=0;k<36;k++)PAL[SKY+k]=rgb(35+k*5,13+k*2,65+k);
  PAL[VIOLET]=rgb(250,131,119);PAL[BLUE]=rgb(131,47,97);PAL[OCEAN]=rgb(203,76,100);
  PAL[PINK]=rgb(255,213,96);PAL[PLUM]=rgb(129,42,77);
 }
 for(int y=0;y<160;y++)line(0,y,240,SKY+(y>>2>35?35:y>>2));
 // Distant striped moon, atmospheric rim and rings.
 for(int y=-19;y<=19;y++)for(int x=-19;x<=19;x++){
  int r=x*x+y*y;
  if(r<=361)dot(204+x,43+y,r>310?VIOLET:((y+(x>>2)+48)&8)?BLUE:OCEAN);
 }
 for(int i=-31;i<=31;i++){
  int y=44-(i>>2);
  if(abs1(i)>17||i<0)dot(204+i,y-4,VIOLET);
  dot(204+i,y+3,ICE);dot(204+i,y+4,VIOLET);
 }
 for(int i=0;i<128;i++)dot((rnd()*240)>>16,(rnd()*123)>>16,(i&3)?VIOLET:ICE);
 for(int x=0;x<240;x++){
  int a=121+(abs1((x&63)-32)>>1)+(rnd()&3);
  int b=129+(abs1(((x+15)&63)-32)>>1)+(rnd()&3);
  line(x,a,1,PINK);box(x,a+1,1,160-a,PLUM);box(x,b,1,160-b,SHADOW);
  int c=146+((x+13)&7)+(rnd()&3);
  box(x,c,1,160-c,INK);
  if((x&3)==2)dot(x,c+3,VIOLET);
 }
}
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
static void heart(int x,int c){
 line(x+1,5,3,c);line(x+6,5,3,c);box(x,6,10,3,c);
 for(int j=1;j<=4;j++)line(x+j,8+j,10-j*2,c);
}
static void reset(void){
 for(int i=0;i<12;i++) drops[i].kind=0;
 mode=PLAY;score=0;lives=config[0];level=1;shield=0;clock=spawn=burst=combo=vx=0;ship=120<<4;
}
#include "make.h"
int points(int streak,int threshold){return streak>=threshold?20:10;}
static void tick(int keys,int pressed){
 if(mode==MAKE){edit(pressed);return;}
 if(mode==PAUSE&&(pressed&A)){begin_edit();return;}
 if(mode==INTRO||mode==OVER){ if(pressed&(A|START))reset();return; }
 if(pressed&START){mode=mode==PLAY?PAUSE:PLAY;return;}
 if(mode!=PLAY)return;
 clock++;if(shield>0)shield--;if(burst>0)burst--;
 int dir=!!(keys&RIGHT)-!!(keys&LEFT);
 int goal=dir*percent(((keys&B)?72:44)*config[1]);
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
    fc=CYAN;
   }else if(!shield){lives--;combo=0;shield=75;fc=RED;}
   else{p->kind=0;continue;}
   burst=16;fx=p->x;fy=y;p->kind=0;
   if(lives<=0){mode=OVER;return;}
  }else if(y>167){if(p->kind==1)combo=0;p->kind=0;}
 }
}
static void prompt(const u8 *msg,int y){
 box(65,y,110,21,INK);box(63,y+2,114,17,INK);
 line(66,y,108,(frames&32)?ICE:CYAN);
 line(66,y+20,108,AQUA);
 label(msg,120,y+4,WHITE);
}
static void render(int keys){
#ifdef PREVIEW
 for(int i=0;i<160*120;i++)buf[i]=bg[i];
#else
 DMA[0]=(u32)bg;DMA[1]=(u32)buf;DMA[2]=0x84000000u|9600;
#endif
 for(int i=0;i<24;i++){
  int y=((frames>>(1+(i&1)))+i*31)&127;
  int x=(i*73+9)&255;
  if(((frames+(i<<3))&127)<13)sparkle(x,y,ICE);else dot(x,y,WHITE);
 }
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
 if(mode==PAUSE||mode==OVER){
  box(45,39,150,83,INK);box(45,39,150,2,VIOLET);box(45,120,150,2,BLUE);
  label(mode==PAUSE?t_pause:t_over,120,48,WHITE);
  label(t_best,93,73,ICE);number(120,74,record,5,GOLD);
  if(mode==PAUSE){
   box(45,117,150,24,INK);box(45,139,150,2,BLUE);
   label(t_enter,120,94,GOLD);prompt(t_resume,113);
  }else prompt(t_restart,92);
 }
}
#ifdef PREVIEW
static u32 rgba[240*160];
static int last;
u8 *settings(void){return config;}
int state(void){return mode;}
void begin(void){
 seed=723;record=frames=clock=last=0;mode=INTRO;scene();buf=screen;
}
u32* frame(int keys){
 tick(keys,keys&~last);last=keys;frames=(frames+1)&65535;
 render(keys);
 for(int i=0;i<240*160;i++){
  u16 c=PAL[(screen[i>>1]>>((i&1)*8))&255];
  rgba[i]=0xff000000|((c&31)<<3)|((c&992)<<6)|((c&31744)<<9);
 }
 return rgba;
}
#else
int main(void){
 for(int i=0;i<125;i++)config[i]=preset.data[i];
 DISP=0x80;seed=723;record=frames=clock=0;mode=INTRO;scene();
 int page=0,last=0;
 for(;;){
  int keys=(~KEYS)&0x3ff;
  tick(keys,keys&~last);last=keys;frames=(frames+1)&65535;
  buf=(volatile u16 *)(0x6000000+page*0xa000);
  render(keys);
  while(LINE>=160){}while(LINE<160){}
  DISP=0x404|(page<<4);page^=1;
 }
}

#endif
