/* Encode an explicit RGB PNG for a controlled comparison with the RGBA copy. */
const WESGalleryRaster = (() => {
  const encoder=new TextEncoder();
  const crcTable=Uint32Array.from({length:256},(_,value)=>{
    for (let bit=0;bit<8;bit++) value=value&1 ? 0xedb88320^(value>>>1) : value>>>1;
    return value;
  });
  function chunk(name,data) {
    const bytes=new Uint8Array(data.length+12);
    const view=new DataView(bytes.buffer);
    view.setUint32(0,data.length);
    bytes.set(encoder.encode(name),4);
    bytes.set(data,8);
    let crc=0xffffffff;
    for(let i=4;i<bytes.length-4;i++) crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
    view.setUint32(bytes.length-4,(crc^0xffffffff)>>>0);
    return bytes;
  }
  async function opaquePng(canvas,context) {
    const {width,height}=canvas;
    const rgba=context.getImageData(0,0,width,height).data;
    const stride=width*3+1;
    const rows=new Uint8Array(stride*height);
    for(let y=0;y<height;y++){
      const row=y*stride;
      rows[row]=1; // PNG Sub filter
      for(let x=0;x<width;x++){
        const source=(y*width+x)*4;
        const target=row+x*3+1;
        for(let channel=0;channel<3;channel++){
          rows[target+channel]=rgba[source+channel]-(x?rgba[source+channel-4]:0);
        }
      }
    }
    const header=new Uint8Array(13);
    const view=new DataView(header.buffer);
    view.setUint32(0,width);
    view.setUint32(4,height);
    header[8]=8;
    header[9]=2; // Truecolor, no alpha channel
    const stream=new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'));
    const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
    const blob=new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',header),
      chunk('IDAT',compressed),chunk('IEND',new Uint8Array())],{type:'image/png'});
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
  return Object.freeze({opaquePng});
})();
