// Serial-first bring-up. No assumptions about LCD wiring or button polarity.
#include <stdio.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_timer.h"
#include "native.h"
#include "transfer.h"
int board_storage_start(void);

static void show(int home){
 printf("\033[2J\033[HPlayBit OS 0.9 | ESP32-S3\n");
 if(home){
  puts("Crystal Cavern   [z] play/resume   [r] restart last RAM copy");
  return;
 }
 printf("hearts %d   gems %d\n",pb_lives(),pb_gems());
 for(int j=0;j<6;j++){
  for(int i=0;i<10;i++)printf("%c ",pb_cell(j*10+i));
  putchar('\n');
 }
 puts("@ you   * crystal   E exit   ! spike   + potion");
 switch(pb_mode()){
 case 0: puts("Z start"); break;
 case 1: puts("WASD move   P pause   H home   V save to NVS"); break;
 case 2: puts("Z MAKE   P resume"); break;
 case 3: puts(pb_won()?"Cleared! Z restart":"Game over. Z restart");break;
 case 4:
  for(int i=0;i<3;i++)printf("%c %s %d\n",pb_selection()==i?'>':' ',i==0?"Life":i==1?"Speed":"Interval",pb_setting(i));
  puts("W/S select   A/D edit   Z apply   X cancel   P defaults");break;
 }
}
void app_main(void){
 fcntl(STDIN_FILENO,F_SETFL,O_NONBLOCK);
 if(!board_storage_start())puts("NVS unavailable; saving disabled");
 static char line[PB_LINE],reply[PB_LINE];
 int count=0,overflow=0;
 int64_t received=0;
 int home=1,prev=-1,oldMode=-1,lastKey=0;
 show(home);
 int64_t next=esp_timer_get_time();
 for(;;){
  if(esp_timer_get_time()<next){vTaskDelay(1);continue;}
  next+=16667;
  if(next<esp_timer_get_time()-50000)next=esp_timer_get_time();
  char c=0;
  if(count&&esp_timer_get_time()-received>3000000){count=0;overflow=0;puts("PB9 TIMEOUT");}
  if(!lastKey&&read(STDIN_FILENO,&c,1)==1){
   if(count||c==':'){
    do{
     received=esp_timer_get_time();
     if(c=='\n'||c=='\r'){
      line[count]=0;
      if(overflow)puts("PB9 INVALID");else{
       pb_exchange(line,reply);puts(reply);
       if(!strcmp(reply,"PB9 STAGED")){home=1;oldMode=-1;show(1);}
      }
      fflush(stdout);count=0;overflow=0;break;
     }
     if(count<PB_LINE-1&&c>=' '&&c<='~')line[count++]=c;else overflow=1;
    }while(read(STDIN_FILENO,&c,1)==1);
    continue;
   }
   if(c>='A'&&c<='Z')c+='a'-'A';
  }
  if(count)continue;
  if(c=='h'){home=1;show(1);continue;}
  if(home){
   if(c!='z'&&c!='r')continue;
   if(c=='r')pb_restore();
   home=0;
   if(pb_mode()!=0)c=0;else c='z';
   oldMode=-1;
  }
  if(c=='v')puts(pb_persist()?"PB9 SAVED":"PB9 SAVE_FAILED");
  int key=c=='a'?32:c=='d'?16:c=='w'?64:c=='s'?128:c=='z'?1:c=='x'?2:c=='p'?8:0;
  pb_tick(key);lastKey=key;
  if(prev!=pb_position()||oldMode!=pb_mode()||key){
   show(0);prev=pb_position();oldMode=pb_mode();
  }
 }
}
