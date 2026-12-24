#include "labels.h"
#include "make_labels.h"
typedef unsigned short u16;
typedef unsigned int u32;
typedef unsigned char u8;
#define REG(a) (*(volatile u16 *)(a))
#define DISP REG(0x4000000)
#define LINE REG(0x4000006)
#define KEYS REG(0x4000130)
#ifndef PB_SIZE
#define PB_SIZE 141
#endif
static u8 config[PB_SIZE];
#ifdef PREVIEW
static u16 PAL[256], screen[160*120];
#else
// Fixed-size parameter block for ROM export. The editor never changes machine code.
const volatile struct {char magic[8]; u8 data[PB_SIZE];} preset={PB_MARKER,{PB_DEFAULTS}};

#define PAL ((volatile u16 *)0x5000000)
#endif
#define DMA ((volatile u32 *)0x40000d4)
enum { SKY=1,INK=38,BLUE,VIOLET,PINK,ROSE,GOLD,CREAM,WHITE,ICE,CYAN,AQUA,OCEAN,PLUM,RED,ORANGE,SHADOW,TEAL };
enum { INTRO,PLAY,PAUSE,OVER,MAKE };
enum { A=1,B=2,START=8,RIGHT=16,LEFT=32,UP=64,DOWN=128 };
static u16 bg[160*120] __attribute__((aligned(4)));
static volatile u16 *buf;
static u32 seed;
static int mode,record,clock,frames;
static int rnd(void){seed=seed*1664525u+1013904223u;return seed>>16;}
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
static void heart(int x,int c){
 line(x+1,5,3,c);line(x+6,5,3,c);box(x,6,10,3,c);
 for(int j=1;j<=4;j++)line(x+j,8+j,10-j*2,c);
}
static void prompt(const u8 *msg,int y){
 box(65,y,110,21,INK);box(63,y+2,114,17,INK);
 line(66,y,108,(frames&32)?ICE:CYAN);
 line(66,y+20,108,AQUA);
 label(msg,120,y+4,WHITE);
}
static void background(void){
#ifdef PREVIEW
 for(int i=0;i<160*120;i++)buf[i]=bg[i];
#else
 DMA[0]=(u32)bg;DMA[1]=(u32)buf;DMA[2]=0x84000000u|9600;
#endif
#ifndef PB_TILED
 for(int i=0;i<24;i++){
  int y=((frames>>(1+(i&1)))+i*31)&127;
  int x=(i*73+9)&255;
  if(((frames+(i<<3))&127)<13)sparkle(x,y,ICE);else dot(x,y,WHITE);
 }
#endif
}
static void overlay(const u8 *title){
  box(45,39,150,83,INK);box(45,39,150,2,VIOLET);box(45,120,150,2,BLUE);
  label(title,120,48,WHITE);
  label(t_best,93,73,ICE);number(120,74,record,5,GOLD);
  if(mode==PAUSE){
   box(45,117,150,24,INK);box(45,139,150,2,BLUE);
   label(t_enter,120,94,GOLD);prompt(t_resume,113);
  }else prompt(t_restart,92);
}
