// Hand-written text for the parts of the page that main.js fills. Facts come from the game's story notes and data.
const ATLAS_ACTS = [
  { id: 'act1', label: 'Phần I', title: 'Đại Xương', range: '01–12', start: 0, end: 11 },
  { id: 'act2', label: 'Phần II', title: 'Quỷ Bưu Điện', range: '13–18', start: 12, end: 17 },
  { id: 'act3', label: 'Phần III', title: 'Di Sản Dân Quốc', range: '19–25', start: 18, end: 24 },
  { id: 'act4', label: 'Phần IV', title: 'U Linh Thuyền', range: '26–36', start: 25, end: 35 },
];
// Verified canonical S-class catastrophic events (0-based chapter indices matching STORY.md / STORY_CANON.md):
// 4: Ngạ Tử Quỷ (ch5), 7: Quỷ Sai phục tô (ch8), 8: Quỷ Họa (ch9), 17: Quỷ Hồ (ch18), 26: U Linh Thuyền đổ bộ (ch27)
const S_GRADE_CHAPTERS = new Set([4, 7, 8, 17, 26]);

const ARCS = [
  'Đèn hành lang Thất Trung tắt ngấm sau ba tiếng gõ cửa. Muốn sống qua đêm nay, Dương Gian phải tự xé rách màn sương đỏ.',
  'Dương Gian cần một triệu tệ để lo hậu sự cho bản thân. Đổi lại là ca trực đêm nhốt một cái bóng không đầu vào hộp vàng.',
  'Hoàng Cương Thôn im lặng đến mức nghe rõ tiếng bước chân mình. Cỗ quan tài giữa làng không tha cho bất kỳ ai đi lẻ.',
  'Nghiêm Lực bị dồn tới sát ranh giới phục tô trong câu lạc bộ ngầm. Giữa căn nhà cổ, chiếc tủ sơn đỏ mở khe mời trao đổi.',
  'Con Quỷ Anh chạy thoát khỏi Thất Trung đêm ấy đã trưởng thành. Sương đen phủ kín Đại Xương, biến cả thành phố thành bàn tiệc.',
  'Trên chuyến xe buýt cũ kỹ không có biển số, chừng nào máy còn nổ thì hàng ghế sau vẫn ngồi yên. Rồi động cơ bỗng lịm đi.',
  'Tờ báo nhuốm máu có thể lột mặt người và viết lại ký ức. Ngoài hành lang khách sạn Khải Tư, một xác chết cầm dao lặng lẽ dẫm lên từng dấu chân.',
  'Nửa cây quỷ nến cháy rụi chỉ trong năm giây khi phòng thí nghiệm thất thủ. Muốn không bị giết ở Đại Kinh, đừng bao giờ đứng một mình.',
  'Cả khu phố ngả sang màu tro lạnh. Khi nhìn thấy người phụ nữ mặc áo đỏ đứng trong khung tranh, mọi chuyện đã quá muộn.',
  'Giai điệu từ chiếc hộp nhạc giữ mạng nhưng đòi nợ bằng lời nguyền. Giữa vòng vây Bằng Hữu Quyển, nhát Sài Đao chém xuống bóng của Phương Thế Minh.',
  'Nhịp gõ cửa quen thuộc lại vang lên, lần này giữa những con phố vắng ở Kobe. Chiếc Đinh Quan Tài được mang theo để đóng chặt món nợ từ Thất Trung.',
  'Về quê ngủ lại một đêm tưởng như yên ả. Giấc mơ bắt đầu tràn sang ban ngày, và con chó dữ vẫn đứng chờ sau cánh cửa.',
  'Tòa bưu điện từ thời Dân Quốc gửi những bức thư đỏ qua tay người sống. Đúng không giờ, mọi ngọn đèn hành lang đồng loạt tắt.',
  'Lá thư đỏ ghi rõ địa chỉ ngôi mộ số 78 ở Phúc Thọ Viên. Giữa nghĩa trang sương lạnh, Diệp Chân đứng chắn ngay lối vào.',
  'Căn phòng 301 ở Minh Nguyệt Tiểu Khu có một bà lão ngồi bất động. Chiếc máy hát đặt trên bàn không được phép ngừng quay.',
  'Bảy ngày canh linh cữu trong tòa cổ trạch treo đầy vải tang. Mỗi ngày có một quy tắc mới, chỉ cần nhớ nhầm một lần là hết.',
  'Tòa bưu điện cần một người quản lý mới để khép lại những chuyến gửi thư chết chóc. Đáp án nằm sau cánh cửa tầng cao nhất.',
  'Nước hồ đen dâng lên từ lòng đất, nuốt chửng từng dãy phố. Đứng trước thảm họa cấp S này, một vị đội trưởng thôi là không đủ.',
  'Một cổ trấn không hề tồn tại trên bản đồ hiện đại. Ở lối vào Thái Bình, Hà Ngân Nhi thử xem người tới có đủ tư cách bước tiếp.',
  'Bốn đời nhà họ Vương nuôi giữ những con quỷ cổ xưa trong tường rêu. Tiếng quả lắc đồng hồ vang lên, kéo thời gian trôi ngược.',
  'Trương Tiện Quang muốn dựng nên một Đào Hoa Nguyên không còn lệ quỷ, bằng cách đưa cả nhân gian bước vào trong bức tranh.',
  'Không còn chỗ cho thỏa hiệp. Các đội trưởng Tổng Bộ và phe Trương Tiện Quang giáp mặt lần cuối giữa thành phố Đại Hán.',
  'Vương San San bặt vô âm tín giữa Bạch Thủy Trấn. Ngoài phố, một dòng người chết vẫn lặng lẽ đi qua không bao giờ dừng bước.',
  'Sâu trong Bạch Thủy Trấn hiện ra nguyên vẹn Đại Xương của ba năm về trước. Đó chỉ là ảo cảnh, nơi không một kết cục cũ nào đổi được.',
  'Chiếc cầu thang gỗ ọp ẹp trong ngôi nhà cũ chỉ chấp nhận bước chân trên những bậc chẵn. Bước sai một nhịp, lối ra lập tức khép lại.',
  'Những Ngự Quỷ Giả nước ngoài bắt tay dựng nên Tổ Chức Quốc Vương. Bàn đàm phán đổ vỡ ngay khi con bài cuối được lật lên.',
  'U Linh Thuyền áp sát bờ biển Đại Hải trong màn sương đặc quánh. Giữa phố vắng, chiếc Xe Buýt Linh Dị lăn bánh tiến thẳng ra chắn mũi tàu.',
  'Trước kế hoạch phản chế Đại Hồng Thủy của Tổng Bộ, chiến tuyến vỡ thành nhiều mảng. Diệp Chân vác kiếm đi săn từng Quốc Vương khắp thành phố.',
  'Dương Gian cùng Diệp Chân bước lên boong đối mặt Thuyền Trưởng. Sau những nhát chém sinh tử, trận chiến chỉ thực sự ngã ngũ trong sân cổ trạch.',
  'Hậu chiến để lại những khoảng trống không ai lấp nổi. Từng vị đội trưởng lần lượt ngã xuống, vòng phong tỏa quanh nhân gian mỏng dần.',
  'Thành phố đổ nát chìm dưới tầng tầng bóng tối. Con mắt đỏ trên trán mở tới tầng thứ chín, đánh thức thứ từng ngủ yên.',
  'Những nhân vật mạnh nhất thời Dân Quốc để lại di sản chống quỷ cho đời sau, cùng món nợ máu chưa từng được thanh toán.',
  'Trước cỗ quan tài gỗ đỏ, Trương Động bước ra với quyền năng xóa sạch mọi dấu vết. Kể cả lệ quỷ cũng phải biến mất không còn tro bụi.',
  'Quay lại Bạch Thủy Trấn vào lúc mọi chuyện sắp đến hồi kết. Trong nghĩa địa cũ, mỗi tấm bia đá dường như đã khắc sẵn một cái tên.',
  'Cánh cửa địa ngục mở toang ở ranh giới hai thế giới. Toàn bộ lệ quỷ bị đày sâu xuống mười tám tầng để nhân gian còn đường thở.',
  'Sáu mươi năm yên bình trôi qua như chưa từng có bóng tối. Một đêm khuya tĩnh lặng, đâu đó lại có tiếng người gọi tên Dương Tiễn.',
];

const PLACES = [
  ['scene_that_trung', 'Hành lang trường học ban đêm, cánh cửa đỏ mở hé có dấu tay', 'Một tiếng gõ dài, hai tiếng gõ ngắn. Nghe thấy là đủ chết, kể cả phát ra từ một đoạn ghi âm cũ.'],
  ['scene_buu_dien', 'Tòa bưu điện thời Dân Quốc đè lên khu nhà xây dở', 'Thư đã cầm trên tay thì phải đưa tận nơi. Xé bỏ, đèn tắt, lệ quỷ tới ngay trong đêm.'],
  ['scene_co_trach', 'Cổ trạch treo vải tang, quan tài gỗ đỏ giữa nhà', 'Bảy ngày canh linh cữu giữa nhà treo vải tang. Đừng để đổ bát cơm máu đặt trước quan tài.'],
  ['scene_quy_ho', 'Mặt hồ đêm, những bàn tay và khuôn mặt chìm dưới nước', 'Đừng chạm vào mặt nước đen. Ai bị ngấm nước hồ sẽ thối rữa từ từ rồi chìm xuống đáy.'],
];

const LORE = {
  quy_sai: 'Áp chế mọi con quỷ yếu thế hơn và tất sát kẻ đi lẻ. Chỉ khi đứng tụ sát vào nhau, cả đội mới tạm qua được một nhịp thở. Nguyên tác, chương 461.',
  quy_doi: 'Nuốt chửng lệ quỷ khác để lớn lên, sinh ra vô số Quỷ Anh và nhả sương đen ăn mòn cả mặt đất.',
  trang_vien_chu: 'Một Quốc Vương, chủ Trang Viên Kinh Hoàng. Đứng từ xa gõ cây gậy khắc đầy mặt người xuống nền, mặt đất lập tức nứt toác. Nguyên tác, chương 1412.',
  hac_anh_quy: 'Lướt qua sau lưng chỉ để cắt gân chân. Người trúng nhát dao sẽ chậm lại từng bước.',
  khoc_phan_quy: 'Tiếng khóc tang lan tỏa thành hình nón trước mặt. Hễ lọt vào tầm nghe, sức đánh của cả đội tự nhiên rũ xuống.',
  nich_thi_quy: 'Mỗi bước đi đều để lại một vũng nước đen lạnh buốt. Đứng trong đó quá lâu, lớp phòng thủ dần mục rữa.',
  quy_ham_nhan: 'Cất giọng gọi đúng tên người đang đánh mạnh nhất trong đội. Ai đáp lời hay quay đầu sẽ lập tức chết đứng.',
  thi_no: 'Lao tới cào bằng cả hai tay rồi ôm ghì lấy mục tiêu, không cho nhúc nhích nửa bước.',
  ngu_quy_gia_tap_su: 'Vẫn là người sống, chưa hẳn thành quỷ. Cánh tay ghép quỷ có thể đấm bật cả hàng trước.',
  ho_ve_tong_bo: 'Lính gác Tổng Bộ. Súng lên nòng bằng đạn bọc vàng và đầu đạn tẩm quỷ hỏa.',
  thu_ha_tieu_cuong: 'Đàn em câu lạc bộ Tiểu Cường. Quấn tấm áo liệm rách làm lá chắn che cho đồng bọn.',
};

const STREET = {
  baoquy: ['Xếp Hạng', 'Sạp báo góc phố rỉ mực đỏ. Bảng xếp hạng các Ngự Quỷ Giả treo ngay dưới mái hiên.'],
  thattrung: ['Triệu Hồn', 'Tiệm vàng mã Tam Nguyên đèn lồng mờ đục. Gọi người mới về đội tại quầy hình nhân giấy.'],
  thuongthong: ['Thượng Thông', 'Cao ốc công ty của Dương Gian: nhận hồ sơ điều tra, đọc thư từ và giữ liên lạc.'],
  tttm: ['Dị Sự', 'Tấm gương soi thông sang mặt bên kia. Cửa vào các ải tìm tài nguyên.'],
  clb: ['Đấu Trường', 'Lưỡi dao bổ củi khổng lồ cắm ngập giữa sân đá. Nơi đưa đội hình ra so đòn với người khác.'],
  nhaco: ['Quỷ Tủ', 'Chiếc tủ sơn đỏ chỉ chịu giao dịch ngang giá. Đổi món này lấy món khác, không thiếu một xu.'],
  statue: ['Thức Tỉnh', 'Bức tượng vàng Dương Gian dựng giữa phố, nơi đủ điều kiện sẽ thức tỉnh thành Dương Tiễn.'],
  caesar: ['Tháp Caesar', 'Khách sạn đèn đỏ tầng thượng, cửa phòng khép hờ. Leo qua từng tầng một để thử giới hạn.'],
  buudien: ['Sự Kiện', 'Quầy Quỷ Bưu Điện nơi những lá thư đen bay vòng quanh bóng đèn. Các sự kiện đặc biệt mở tại đây.'],
  tongbo: ['Tổng Bộ', 'Phòng họp kín của các đội trưởng, nơi thông qua những quyết định khó quay đầu.'],
  bus: ['Phiêu Lưu', 'Trạm Xe Buýt Linh Dị ở cuối con phố. Bước lên xe là bắt đầu chuyến đi vào cốt truyện.'],
};

const ARENAS = [['school', 'Sân Thất Trung'], ['village', 'Hoàng Cương Thôn'], ['oldhouse', 'Nhà Cổ Dân Quốc'], ['temple', 'Đấu Trường']];
