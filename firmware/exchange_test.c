#include "main/native.h"
#include "main/transfer.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
static PBRecord disk[2];
static int tear=-1;
static int read_slot(int i,PBRecord *rec){*rec=disk[i];return 1;}
static int write_slot(int i,const PBRecord *rec){
 memcpy(&disk[i],rec,tear>=0?(size_t)tear:sizeof(*rec));return tear<0;
}
int main(int argc,char **argv){
 (void)argv;
 pb_storage_begin(read_slot,write_slot);
 char in[PB_LINE],out[PB_LINE];
 if(argc>1){
  while(fgets(in,sizeof(in),stdin)){
   in[strcspn(in,"\r\n")]='\0';
   if(!strcmp(in,"BOOT")){pb_storage_begin(read_slot,write_slot);continue;}
   pb_exchange(in,out);puts(out);fflush(stdout);
  }
  return 0;
 }
 unsigned char data[318];pb_export_level(data);
 assert(pb_valid_level(data)&&data[0]==3);
 assert(pb_persist());
 data[0]=4;pb_import_level(data);assert(pb_persist());
 PBRecord before=disk[0];
 for(tear=0;tear<(int)sizeof(PBRecord);tear++){
  disk[0]=before;data[0]=5;pb_import_level(data);assert(!pb_persist());
  pb_storage_begin(read_slot,write_slot);pb_export_level(data);assert(data[0]==4);
 }
 tear=-1;
 pb_storage_begin(read_slot,write_slot);pb_export_level(data);assert(data[0]==4);
 data[0]=5;pb_import_level(data);assert(pb_persist());
 disk[0].data[20]^=1;
 pb_storage_begin(read_slot,write_slot);pb_export_level(data);assert(data[0]==4);
 data[141]=1;assert(!pb_valid_level(data));
 pb_export_level(data);data[125]=255;assert(!pb_valid_level(data));
 pb_export_level(data);data[2]=99;assert(!pb_valid_level(data));
 pb_exchange(":PUT",out);assert(!strcmp(out,"PB9 INVALID"));
 puts("Two-slot persistence: reboot, torn write, corruption, bad rules, map and blocks passed.");
}
