using System;
using Windows.Media.Ocr;
using Windows.Storage;
using Windows.Graphics.Imaging;
class ReadPage {
 static T Wait<T>(Windows.Foundation.IAsyncOperation<T> op){
  while(op.Status==Windows.Foundation.AsyncStatus.Started)System.Threading.Thread.Sleep(10);
  return op.GetResults();
 }
 static void Main(string[] args){
  Console.OutputEncoding=new System.Text.UTF8Encoding(false);
  var file=Wait(StorageFile.GetFileFromPathAsync(args[0]));
  using(var stream=Wait(file.OpenReadAsync())){
   var decoder=Wait(BitmapDecoder.CreateAsync(stream));
   using(var bitmap=Wait(decoder.GetSoftwareBitmapAsync())){
    var engine=OcrEngine.TryCreateFromUserProfileLanguages();
    if(engine==null)return;
    var result=Wait(engine.RecognizeAsync(bitmap));
    foreach(var line in result.Lines)Console.WriteLine(line.Text);
   }
  }
 }
}
