[Türkçe](#turkce) | [English](#english)

<a id="turkce"></a>

# yoruldum-volume-master

Brave, Chrome ve Edge için ses eklentisi. Açık sekmenin sesini %0 ile %600 arasında ayarlar, konuşmaları ya da basları öne çıkarır ve ses çalan sekmeler arasında tek tıkla geçiş yapar. Arayüz Türkiye'de Türkçe, diğer ülkelerde İngilizce açılır.

## Ekran görüntüleri

<p align="center">
  <img src="images/01-panel.webp" alt="YouTube'da açık yoruldum-volume-master paneli">
</p>

<table>
  <tr>
    <td align="center"><img src="images/02-voice.webp" width="260" alt="Konuşma ayarıyla %400 ses"><br><sub>%400 ses ve Konuşma ayarı</sub></td>
    <td align="center"><img src="images/03-restore.webp" width="260" alt="Kayıtlı sesi geri yükleme"><br><sub>Site için kayıtlı sese tek tıkla dönme</sub></td>
    <td align="center"><img src="images/04-settings.webp" width="260" alt="Ayarlar"><br><sub>Ayarlar</sub></td>
  </tr>
</table>

<sub>Örnek video: manifest – TRALALA (Official Music Video)</sub>

## Özellikler

- **%600'e kadar ses:** kaydırıcıyla, fare tekerleğiyle ya da ok tuşlarıyla ayarla. Yüzdeye çift tıklayınca %100'e döner.
- **Ses ayarları:** Varsayılan, Konuşma (sesleri netleştirir) ve Bas.
- **Ses çalan sekmeler:** o an ses çıkaran tüm sekmeler listelenir, birine basınca o sekmeye geçersin. Sesi değiştirilmiş sekmelerde yüzde görünür.
- **Site başına hatırlama:** bir sitede sesi değiştirirsen sonra o siteye döndüğünde tek tıkla aynı sese dönebilirsin. Ayarlardan kapatılabilir.
- Sesi değiştirilen sekmenin ikonunda yüzde rozeti görünür.

## Kurulum

1. Sayfanın üstündeki **Code → Download ZIP** ile indirip bir klasöre çıkar ya da:

   ```bat
   git clone https://github.com/buneabicimyeter/yoruldum-volume-master.git
   ```

2. Tarayıcıda `chrome://extensions` (Brave: `brave://extensions`, Edge: `edge://extensions`) sayfasını aç.
3. Sağ üstten **Geliştirici modu**'nu aç.
4. **Paketlenmemiş öğe yükle**'ye bas ve projenin klasörünü seç.

## Notlar

- Tarayıcı, bir sekmenin sesini ancak eklentiyi o sekmedeyken açtığında yakalamaya izin verir. Bu yüzden ses yalnızca açık sekme için ayarlanır.
- Ses ayarlanırken sekmenin başlığında tarayıcının "paylaşılıyor" simgesi görünür. Sesi %100 ve Varsayılan'a döndürünce kaybolur.
- Tarayıcının kendi sayfalarında (`chrome://` gibi) ve Web Mağazası'nda ses ayarlanamaz.
- %100'ün üstünde ses bozulmasın diye sesin sonunda bir sınırlayıcı var, ama çok yüksek seviyelerde yine de cızırtı olabilir.

## Lisans

[MIT](LICENSE)

---

<a id="english"></a>

# yoruldum-volume-master

A volume extension for Brave, Chrome and Edge. It sets the current tab's volume anywhere from 0% to 600%, brings out voices or bass, and lets you jump between tabs playing audio with one click. The interface is in Turkish in Turkey and in English elsewhere.

## Screenshots

<p align="center">
  <img src="images/en/01-panel.webp" alt="yoruldum-volume-master panel open on YouTube">
</p>

<table>
  <tr>
    <td align="center"><img src="images/en/02-voice.webp" width="260" alt="400% volume with the Voice preset"><br><sub>400% volume with the Voice preset</sub></td>
    <td align="center"><img src="images/en/03-restore.webp" width="260" alt="Restoring a saved volume"><br><sub>One click back to the site's saved volume</sub></td>
    <td align="center"><img src="images/en/04-settings.webp" width="260" alt="Settings"><br><sub>Settings</sub></td>
  </tr>
</table>

<sub>Sample video: manifest – TRALALA (Official Music Video)</sub>

## Features

- **Up to 600% volume:** use the slider, the mouse wheel or the arrow keys. Double-click the percentage to go back to 100%.
- **Sound presets:** Default, Voice (clearer speech) and Bass.
- **Tabs playing audio:** every tab making sound is listed; click one to switch to it. Tabs with a changed volume show their percentage.
- **Remember per site:** change the volume on a site and you can bring it back with one click next time. You can turn this off in Settings.
- The extension icon shows a percentage badge on tabs whose volume you changed.

## Install

1. Download with **Code → Download ZIP** at the top of this page and unzip it, or:

   ```bat
   git clone https://github.com/buneabicimyeter/yoruldum-volume-master.git
   ```

2. Open `chrome://extensions` (Brave: `brave://extensions`, Edge: `edge://extensions`).
3. Turn on **Developer mode** in the top right.
4. Click **Load unpacked** and pick the project folder.

## Notes

- The browser only lets an extension capture a tab's audio when you open the extension on that tab, so the volume applies to the current tab.
- While the volume is changed, the browser shows its "sharing" icon on the tab. It goes away when you go back to 100% and Default.
- The browser's own pages (such as `chrome://`) and the Web Store can't be changed.
- A limiter at the end keeps loud volumes from clipping, but very high levels can still crackle.

## License

[MIT](LICENSE)
