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
 puts("Game loop: 30 / 40 points, miss, cancel, apply, restore passed.");
}
