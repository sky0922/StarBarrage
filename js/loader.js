// 手動刷新只改變本次載入的網址，正常開啟仍使用各檔的版本快取。
const refreshStamp=new URL(location.href).searchParams.get('refresh');

// 同一頁的腳本、樣式、圖像及音效共用標記，避免混用新舊素材。
function gameAsset(path){
  if(!refreshStamp) return path;
  const url=new URL(path,document.baseURI);
  url.searchParams.set('refresh',refreshStamp);
  return url.href;
}

// 依入口頁清單平行下載，依原始順序執行相依腳本。
function loadGameFiles(){
  const files=document.getElementById('gameFiles').content;
  if(refreshStamp){
    const style=document.documentElement.style;
    style.setProperty('--gold-image','url("'+gameAsset('gold.svg')+'")');
    style.setProperty('--cup-image','url("'+gameAsset('assets/cup.svg?v=crowns1')+'")');
  }
  for(const resource of files.children){
    const node=document.createElement(resource.localName);
    if(resource.localName==='link'){
      node.rel='stylesheet';
      node.href=gameAsset(resource.getAttribute('href'));
    }else{
      node.async=false;
      node.src=gameAsset(resource.getAttribute('src'));
    }
    document.head.append(node);
  }
}

loadGameFiles();
