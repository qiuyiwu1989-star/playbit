// One data-only Cavern project. The checksum detects accidents, not authorship.
#include <stdio.h>
#include <string.h>
#include "native.h"
#include "transfer.h"
enum { MAGIC=0x39434250 };
static PBRead read_slot;
static PBWrite write_slot;
static int active_slot;
static uint32_t latest;
static uint32_t check(const unsigned char *data,uint32_t generation){
 uint32_t v=2166136261u^generation;
 for(int j=0;j<PB_LEVEL_BYTES;j++)v=(v^data[j])*16777619u;
 return v;
}
int pb_valid_level(const unsigned char *d){
 if(!d[0]||d[0]>5||!d[1]||d[1]>4||!d[2]||d[2]>3||!d[3]||d[3]>3||
    d[4]>1||d[5]>2||d[6]!=1||d[124]<2||d[124]>12)return 0;
 for(int pose=0;pose<2;pose++){
  int drawn=0;
  for(int i=0;i<117;i++){
   int ink=d[(pose?201:7)+i];
   if(ink>7)return 0;
   drawn+=ink;
  }
  if(!drawn)return 0;
 }
 int done=0;
 for(int i=125;i<141;i+=4){
  int event=d[i],cond=d[i+1],effect=d[i+2],value=d[i+3];
  if(!event&&!cond&&!effect&&!value){done=1;continue;}
  if(done||!event||event>4||cond>10||effect<1||effect>3||!value||value>(effect==1?1:effect==2?5:3))return 0;
 }
 const unsigned char *map=d+141;
 int start=-1,exits=0;
 for(int i=0;i<60;i++){
  if(map[i]>6)return 0;
  if(map[i]==2){if(start!=-1)return 0;start=i;}
  exits+=map[i]==3;
 }
 if(start<0||exits!=1)return 0;
 int queue[60]={start},length=1;
 unsigned char seen[60]={0};seen[start]=1;
 for(int i=0;i<length;i++){
  int pos=queue[i];int next[]={pos-10,pos+10,pos-1,pos+1};
  for(int j=0;j<4;j++){
   int n=next[j];
   if(n<0||n>=60||(j>=2&&pos/10!=n/10)||seen[n]||map[n]==1)continue;
   seen[n]=1;queue[length++]=n;
  }
 }
 for(int i=0;i<60;i++)if(!seen[i]&&(map[i]==3||map[i]==4))return 0;
 return 1;
}
static int valid(const PBRecord *r){
 for(int i=0;i<4;i++)if(r->tail[3-i]!=(unsigned char)(r->generation>>(i*8)))return 0;
 return r->magic==MAGIC&&r->generation&&r->checksum==check(r->data,r->generation)&&pb_valid_level(r->data);
}
void pb_storage_begin(PBRead reader,PBWrite writer){
 read_slot=reader;write_slot=writer;active_slot=-1;latest=0;
 pb_boot();
 PBRecord r;
 for(int i=0;i<2;i++)if(reader(i,&r)&&valid(&r)&&r.generation>latest){
  latest=r.generation;active_slot=i;pb_import_level(r.data);
 }
}
int pb_persist(void){
 if(pb_mode()==4||!write_slot||latest==UINT32_MAX)return 0;
 PBRecord r={.magic=MAGIC,.generation=latest+1},verify;
 pb_export_level(r.data);
 if(!pb_valid_level(r.data))return 0;
 for(int i=0;i<4;i++)r.tail[3-i]=(unsigned char)(r.generation>>(i*8));
 r.checksum=check(r.data,r.generation);
 int slot=active_slot==0?1:0;
 if(!write_slot(slot,&r)||!read_slot(slot,&verify)||!valid(&verify)||
    r.generation!=verify.generation||memcmp(r.data,verify.data,PB_LEVEL_BYTES))return 0;
 latest=r.generation;active_slot=slot;pb_save();return 1;
}
static int nibble(char c){
 return c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:-1;
}
void pb_exchange(const char *line,char reply[PB_LINE]){
 unsigned char data[PB_LEVEL_BYTES];pb_export_level(data);
 uint32_t token=check(data,0);
 if(!strcmp(line,":GET")){
  static const char digits[]="0123456789abcdef";
  int pos=snprintf(reply,PB_LINE,"PB9 DATA %08lx ",(unsigned long)token);
  for(int i=0;i<PB_LEVEL_BYTES;i++){
   reply[pos++]=digits[data[i]>>4];reply[pos++]=digits[data[i]&15];
  }
  reply[pos]=0;return;
 }
 if(!strncmp(line,":SAVE ",6)){
  char expected[9];
  snprintf(expected,sizeof(expected),"%08lx",(unsigned long)token);
  if(strcmp(line+6,expected)){strcpy(reply,"PB9 CONFLICT");return;}
  strcpy(reply,pb_persist()?"PB9 SAVED":"PB9 SAVE_FAILED");return;
 }
 strcpy(reply,"PB9 INVALID");
 if(strncmp(line,":PUT ",5)||strlen(line)!=23+PB_LEVEL_BYTES*2||line[13]!=' '||line[22]!=' ')return;
 if(pb_mode()==4){strcpy(reply,"PB9 BUSY");return;}
 char expected[9];
 snprintf(expected,sizeof(expected),"%08lx",(unsigned long)token);
 if(strncmp(line+5,expected,8)){strcpy(reply,"PB9 CONFLICT");return;}
 for(int i=0;i<PB_LEVEL_BYTES;i++){
  int a=nibble(line[23+i*2]),b=nibble(line[24+i*2]);
  if(a<0||b<0)return;
  data[i]=(unsigned char)(16*a+b);
 }
 snprintf(expected,sizeof(expected),"%08lx",(unsigned long)check(data,0));
 if(strncmp(line+14,expected,8)||!pb_valid_level(data))return;
 pb_import_level(data);strcpy(reply,"PB9 STAGED");
}
