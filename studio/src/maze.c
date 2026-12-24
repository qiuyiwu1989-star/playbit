// Crystal Cavern. A step runs to completion, even for a short button tap.
#define PB_MARKER "PBXMA001"
#define PB_SIZE 318
#define PB_TILED
#define PB_DEFAULTS 3,2,1,1,1,0,1,[124]=5,[141]=2,[150]=3
#include "runtime.h"
#include "maze_labels.h"
#include "../../sdk/blocks.h"
enum { FLOOR,WALL,ENTRY,DOOR,GEM,SPIKE,TONIC };
static u8 tiles[60];
static int col,row,dx,dy,travel,pose,elapsed,life,found,total,notice,won;
static void load_level(void){
 col=row=dx=dy=travel=pose=elapsed=found=total=notice=won=0;
 life=config[0];
 for(int j=0;j<6;j++)for(int i=0;i<10;i++){
  int k=j*10+i;tiles[k]=config[141+k];
  if(tiles[k]==ENTRY){col=i;row=j;}
  if(tiles[k]==GEM)total++;
 }
}
static void reset(void){load_level();mode=PLAY;clock=0;start_blocks(&life);}
#define PB_EDIT {0,1,124}
#define PB_LIMITS {{1,5,1,3},{1,4,1,2},{2,12,1,5}}
#define PB_LABELS {t_life,t_speed,t_anim}
#include "make.h"
#ifdef PREVIEW
int location(void){return row*10+col;}
int crystals(void){return found;}
int victory(void){return won;}
int gait(void){return pose;}
#endif
static void arrive(void){
 col+=dx;row+=dy;travel=0;
 int k=row*10+col;
 switch(tiles[k]){
 case GEM:
  found++;tiles[k]=FLOOR;
  if(found>record)record=found;
  dispatch(ON_SUCCESS,found,&life);break;
 case SPIKE:
  life-=config[2];if(life<0)life=0;
  dispatch(ON_DAMAGE,found,&life);
  if(!life)mode=OVER;
  break;
 case TONIC:
  life+=config[3];if(life>config[0])life=config[0];tiles[k]=FLOOR;
  dispatch(ON_SPECIAL,found,&life);break;
 case DOOR:
  if(found==total){won=1;mode=OVER;}else notice=42;
  break;
 }
}
static void tick(int keys,int pressed){
 if(mode==MAKE){edit(pressed);return;}
 if(mode==PAUSE&&(pressed&A)){begin_edit();return;}
 if(mode==INTRO||mode==OVER){if(pressed&(A|START))reset();return;}
 if(pressed&START){mode=mode==PLAY?PAUSE:PLAY;return;}
 if(mode!=PLAY)return;
 update_blocks();clock++;if(notice)notice--;
 if(!travel){
  dx=!!(keys&RIGHT)-!!(keys&LEFT);
  dy=dx?0:!!(keys&DOWN)-!!(keys&UP);
  int x=col+dx,y=row+dy;
  if((!dx&&!dy)||(unsigned)x>=10||(unsigned)y>=6||tiles[y*10+x]==WALL){
   pose=elapsed=0;return;
  }
 }
 if(++elapsed>=config[124]){elapsed=0;pose^=1;}
 int speed=config[1]*2;
 if((keys&B)&&config[4])speed*=2;
 if(turbo)speed+=speed/2;
 travel+=speed;
 if(travel>=48)arrive();
}
static void gem(int x,int y){
 for(int i=-8;i<=8;i++){
  int w=(8-abs1(i))*3>>2;
  line(x-w,y+i,w+1,i<0?ICE:AQUA);
  line(x+1,y+i,w,i<0?CYAN:OCEAN);
 }
 sparkle(x-2,y-2,WHITE);
}
static void terrain(int i,int j,int tile){
 int x=i*24,y=22+j*23;
 box(x,y,24,23,INK);box(x+1,y+1,23,22,SHADOW);
 line(x+4,y+5,3,BLUE);dot(x+18,y+16,BLUE);
 if(tile==WALL){
  box(x+1,y+1,22,20,PLUM);box(x+1,y+1,22,15,BLUE);
  box(x+2,y+1,20,3,VIOLET);line(x+3,y+1,8,ICE);
  box(x+6,y+9,16,2,PLUM);box(x+13,y+4,2,5,PLUM);
 }
}
static void bake_map(void){
 buf=bg;
 for(int j=0;j<6;j++)for(int i=0;i<10;i++)terrain(i,j,config[141+j*10+i]);
}
static void items(int i,int j,int tile){
 int x=i*24,y=22+j*23;
 if(tile==DOOR){
  int c=found==total?CYAN:GOLD;
  box(x+3,y+4,18,17,BLUE);box(x+5,y+2,14,19,c);box(x+7,y+5,10,16,INK);
  if(found!=total){box(x+10,y+9,4,5,c);box(x+11,y+13,2,3,c);}
  else{box(x+7,y+18,10,3,c);sparkle(x+12,y+10,WHITE);}
 }else if(tile==GEM)gem(x+12,y+11+((frames>>4)&1));
 else if(tile==SPIKE){
  for(int k=0;k<3;k++)for(int h=0;h<10;h++){
   int u=(h*171)>>9;line(x+5+7*k-u,y+6+h,2*u+1,h<4?CREAM:RED);
  }
  line(x+2,y+16,20,ORANGE);
 }else if(tile==TONIC){
  box(x+6,y+7,12,11,RED);box(x+8,y+5,8,15,RED);
  box(x+11,y+8,2,8,WHITE);box(x+8,y+11,8,2,WHITE);
 }else if(tile==ENTRY)line(x+4,y+19,16,TEAL);
}
static void explorer(int x,int y){
 static const u8 ink[]={0,WHITE,ICE,AQUA,BLUE,RED,GOLD,VIOLET};
 const u8 *pixels=config+(pose?201:7);
 line(x-8,y+9,16,INK);
 for(int j=0;j<9;j++)for(int i=0;i<13;i++){
  int c=pixels[j*13+i]&7;
  if(c)box(x-13+i*2,y-10+j*2,2,2,ink[c]);
 }
}
static void render(int keys){
 (void)keys;
 if(mode==INTRO)load_level();
 if(mode==MAKE){background();make_panel();return;}
 background();
 for(int j=0;j<6;j++)for(int i=0;i<10;i++){
  int tile=tiles[j*10+i];if(tile>WALL)items(i,j,tile);
 }
 int x=col*24+12+dx*(travel>>1);
 // Vertical displacement follows the same 48 substeps as horizontal movement.
 int y=row*23+34+dy*((travel*491)>>10);
 explorer(x,y);
 box(0,0,240,22,INK);gem(11,10);number(22,5,found,2,WHITE);number(48,5,total,2,ICE);
 for(int i=0;i<9;i++)dot(45-(i>>1),5+i,ICE);
 for(int i=0;i<config[0];i++)heart(222-12*i,i<life?RED:BLUE);
 if(mode==INTRO){
  box(40,40,160,80,INK);line(40,40,160,GOLD);line(40,119,160,VIOLET);
  label(t_maze,120,48,WHITE);label(t_hunt,120,75,ICE);prompt(t_start,93);return;
 }
 if(notice)label(t_locked,114,5,GOLD);
 else if(found==total)label(t_door,114,5,CYAN);
 else for(int i=0;i<3;i++)sparkle(105+i*12,10,i==1?GOLD:VIOLET);
 draw_blocks(x,y);
 if(mode==PAUSE||mode==OVER)overlay(mode==PAUSE?t_pause:won?t_escape:t_over);
}
#include "platform.h"
