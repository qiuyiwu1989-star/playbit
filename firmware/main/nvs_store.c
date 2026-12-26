// Never erase existing partitions on initialization or write failure.
#include "nvs_flash.h"
#include "nvs.h"
#include "transfer.h"
static nvs_handle_t handle;
static int ready;
static const char *key(int slot){return slot?"level_b":"level_a";}
static int read_record(int slot,PBRecord *out){
 size_t size=sizeof(*out);
 return ready&&nvs_get_blob(handle,key(slot),out,&size)==ESP_OK&&size==sizeof(*out);
}
static int write_record(int slot,const PBRecord *in){
 return ready&&nvs_set_blob(handle,key(slot),in,sizeof(*in))==ESP_OK&&nvs_commit(handle)==ESP_OK;
}
int board_storage_start(void){
 ready=nvs_flash_init()==ESP_OK&&nvs_open("playbit",NVS_READWRITE,&handle)==ESP_OK;
 pb_storage_begin(read_record,write_record);return ready;
}
