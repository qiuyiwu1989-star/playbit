// Exercise the actual game update loop without a browser or USB.
#include <assert.h>
#include <stdio.h>
#define PREVIEW
#include "../src/game.c"
static void star_event(int caught){
 drops[0]=(Drop){caught?120:10,(caught?126:168)*16,0,1};
 spawn=100;
 tick(0,0);
}
static void hit(int key){tick(key,key);tick(0,0);}
int main(void){
 config[0]=3;config[1]=100;config[2]=25;config[3]=36;config[4]=100;config[124]=5;
 begin();hit(A);
 for(int i=0;i<3;i++)star_event(1);
 assert(score==30&&combo==3);
 hit(START);hit(A);hit(UP);hit(LEFT);hit(LEFT);
 assert(mode==MAKE&&pending[2]==3&&config[124]==5);
 hit(B);assert(mode==PAUSE&&score==30&&config[124]==5);
 hit(A);hit(RIGHT);hit(DOWN);hit(RIGHT);hit(DOWN);hit(LEFT);hit(LEFT);hit(A);
 assert(mode==PLAY&&score==0&&lives==4&&config[4]==105&&config[124]==3);
 for(int i=0;i<3;i++)star_event(1);
 assert(score==40);star_event(0);star_event(1);
 assert(combo==1&&score==50);
 hit(START);hit(A);hit(START);hit(A);
 assert(mode==PLAY&&config[124]==5&&config[0]==3&&config[4]==100);
 const u8 script[]={ON_SUCCESS,8,BOOST,2,ON_DAMAGE,2,HEAL,1,ON_DAMAGE,2,SPARK,3,ON_SPECIAL,0,SPARK,1};
 for(int i=0;i<16;i++)config[125+i]=script[i];
 reset();star_event(1);star_event(1);assert(!turbo);
 star_event(1);assert(turbo==120&&triggered(0)==1&&score==30);
 drops[0]=(Drop){120,126*16,0,2};tick(0,0);
 assert(lives==3&&triggered(1)==1&&triggered(2)==0);
 star_event(0);assert(triggered(3)==1&&tint==GOLD);
 reset();assert(!triggered(0)&&!glint&&!turbo);
 puts("Game loop: 30 / 40 points, miss, cancel, apply, restore passed.");
}
