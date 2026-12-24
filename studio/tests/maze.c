#include <assert.h>
#include <stdio.h>
#define PREVIEW
#include "../src/maze.c"
static void walk(int dir){
 tick(dir,dir);
 for(int i=1;i<12;i++)tick(0,0);
}
int main(void){
 const u8 settings0[PB_SIZE]={3,2,1,1,1,0,1,[124]=5,[125]=ON_SUCCESS,0,SPARK,2,[141]=ENTRY,DOOR,GEM,SPIKE,TONIC,WALL};
 for(int i=0;i<PB_SIZE;i++)config[i]=settings0[i];
 begin();tick(A,A);
 walk(UP);assert(location()==0);
 walk(RIGHT);assert(location()==1&&mode==PLAY&&notice>0);
 walk(RIGHT);assert(found==1&&triggered(0)==1);
 walk(RIGHT);assert(life==2);walk(RIGHT);assert(life==3);
 walk(RIGHT);assert(location()==4);
 walk(LEFT);walk(LEFT);walk(LEFT);assert(won&&mode==OVER);
 reset();for(int i=0;i<5;i++)tick(RIGHT,0);
 assert(gait()==1);tick(START,START);assert(mode==PAUSE);
 puts("Maze events, walls, locked exit, potion, gait, pause and win passed.");
}
