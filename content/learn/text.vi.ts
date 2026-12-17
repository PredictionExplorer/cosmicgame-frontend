import { chaosZeroParagraphs } from '@/content/chaos-zero/text.vi';
import { AUDIT_FINDINGS_TOTAL, HACKEN_AUDIT } from '@/content/legal/audit';
import { protocolFacts } from '@/content/protocol-facts';

import type { LearnText } from './structure';

/** Vietnamese learn copy, keyed by the skeleton in structure.ts. */
export const learnTextVi = {
  hub: {
    meta: {
      title: 'Tìm hiểu Cosmic Signature | Nghệ thuật trên chuỗi, chu kỳ trình diễn và Arbitrum',
      description:
        'Tìm hiểu cách Cosmic Signature hoạt động: chu kỳ trình diễn, nét bút, CST, nghệ thuật NFT ba vật thể, hợp đồng Arbitrum, neo giữ, hàng hóa công và giải đáp về rủi ro.',
    },
    h1: 'Tìm hiểu Cosmic Signature',
    intro:
      'Tìm hiểu Cosmic Signature qua các hướng dẫn về chu kỳ trình diễn, nét bút và nghệ thuật NFT ba vật thể được tạo từ dữ liệu trên Arbitrum.',
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: 'Tìm hiểu',
    },
    groups: {
      start: {
        title: 'Bắt đầu từ đây',
        description:
          'Bốn hướng dẫn về giao thức là gì, một chu kỳ diễn ra thế nào, nét bút làm gì và tác phẩm đến từ đâu.',
      },
      mechanics: {
        title: 'Cách vận hành',
        description:
          'Chuỗi khối mà giao thức chạy trên đó, các hợp đồng, CST và Hội đồng Vũ trụ, cùng neo giữ.',
      },
      context: {
        title: 'Bối cảnh',
        description:
          'Hàng hóa công, nơi sưu tầm và giao dịch tác phẩm, và những gì giao thức không phải.',
      },
    },
    whitePaper: {
      eyebrow: 'Tài liệu tham chiếu đầy đủ',
      readLabel: 'Đọc sách trắng',
    },
    quizCta: {
      heading: 'Kiểm tra kiến thức về giao thức',
      body: 'Một trăm câu hỏi trong ba cấp độ, rút từ sách trắng. Mỗi câu trả lời giải thích quy tắc phía sau và chỉ đến phần giải quyết câu hỏi đó.',
      linkLabel: 'Làm trắc nghiệm',
    },
  },
  articleUi: {
    breadcrumbs: {
      homeLabel: 'Cosmic Signature',
      learnLabel: 'Tìm hiểu',
    },
    guideTemplate: 'Hướng dẫn {number}/{total}',
    readingTimeTemplate: '{minutes} phút đọc',
    nextGuideLabel: 'Hướng dẫn tiếp theo',
    contents: {
      railLabel: 'Trên trang này',
      openLabel: 'Mục lục',
      backToTopLabel: 'Lên đầu trang',
    },
    headingLinkTemplate: 'Liên kết đến mục này: {title}',
    relatedResourcesHeading: 'Tài nguyên liên quan',
    contractsFigure: {
      title: 'Các hợp đồng cốt lõi trên Arbitrum One',
      caption:
        'Mỗi địa chỉ mở trên Arbiscan. Trang hợp đồng liệt kê mọi địa chỉ chính thức, gồm cả các kho và ví.',
    },
  },
  articles: {
    'what-is-cosmic-signature': {
      cardTitle: 'Giao thức là gì',
      cardDescription:
        'Nghệ thuật tạo sinh trên Arbitrum, do nét bút của mỗi chu kỳ trình diễn định hình.',
      title: 'Cosmic Signature là gì? | Cosmic Signature',
      description:
        'Cosmic Signature là giao thức nghệ thuật tạo sinh trên chuỗi Arbitrum, nơi các nét bút của chu kỳ trình diễn định hình tác phẩm NFT ba vật thể tất định.',
      h1: 'Cosmic Signature là gì?',
      summary:
        'Cosmic Signature là giao thức nghệ thuật tạo sinh trên chuỗi Arbitrum. Người tham gia đặt nét bút trong các chu kỳ trình diễn, và những nét bút đó định hình tác phẩm Cosmic Signature NFT tất định được tạo từ dữ liệu trên chuỗi.',
      sections: [
        {
          heading: 'Định nghĩa ngắn',
          body: [
            'Cosmic Signature kết hợp việc tham gia blockchain công khai, tạo nghệ thuật tất định và phân bổ của giao thức. Giao thức chạy trên Arbitrum, một mạng Layer 2 của Ethereum, nên các hành động và bản ghi quan trọng đều hiển thị trên chuỗi.',
            'Mỗi chu kỳ trình diễn thu thập các nét bút. Khi chu kỳ hoàn tất, Signature cuối cùng được khắc thành tác phẩm NFT và Dự trữ chu kỳ được phân phối qua các luồng phân bổ do giao thức định nghĩa, bao gồm phần phân bổ hàng hóa công hiện được chuyển đến Protocol Guild.',
          ],
        },
        {
          heading: 'Vì sao cái tên quan trọng',
          body: [
            'Từ Signature chỉ tác phẩm cuối cùng mà một chu kỳ tạo ra. Mỗi nét bút ảnh hưởng đến bối cảnh chu kỳ, thứ cuối cùng trở thành một phần lịch sử giao thức xoay quanh Signature đó.',
          ],
        },
        {
          heading: 'Điều gì làm giao thức khác biệt',
          body: [
            'Cosmic Signature không chỉ là một phòng trưng bày và cũng không chỉ là một giao diện hợp đồng thông minh. Đây là một giao thức theo chu kỳ, nơi các hành động công khai trên chuỗi, đầu ra hình ảnh tất định và cơ chế phân bổ được kết nối với nhau. Signature cuối cùng của một chu kỳ có ý nghĩa vì nó đến từ một quy trình công khai chung, không phải từ một nút tạo riêng tư.',
            'Chu kỳ, Signature, NFT, CST, neo giữ, Hội đồng Vũ trụ và phân bổ Hàng hóa công là những thành phần liên kết với nhau. Bạn có thể theo dõi từng thành phần trong ứng dụng và đối chiếu với bản ghi trên Arbitrum.',
          ],
        },
        {
          heading: 'Cách đọc dữ liệu công khai',
          body: [
            'Trong ứng dụng, bạn có thể theo dõi chu kỳ hiện tại, thống kê, người nhận phân bổ, địa chỉ hợp đồng, bản ghi phòng trưng bày và lịch sử đóng góp mà không cần kết nối ví: mọi con số đều đến từ bản ghi công khai trên Arbitrum.',
            'Hãy đọc quy tắc ở đây, rồi mở ứng dụng để xem quy tắc đó áp dụng thế nào cho chu kỳ hiện tại: chi phí nét bút lúc này, thời gian còn lại và những gì đã được ghi nhận.',
          ],
        },
      ],
    },
    'how-the-performance-cycle-works': {
      cardTitle: 'Chu kỳ trình diễn',
      cardDescription:
        'Cách một chu kỳ mở ra, chạy theo đồng hồ, hoàn tất và phân bổ Dự trữ chu kỳ.',
      title: 'Chu kỳ trình diễn Cosmic Signature hoạt động như thế nào | Cosmic Signature',
      description:
        'Tìm hiểu cách các chu kỳ trình diễn Cosmic Signature dùng cửa sổ hiệu chỉnh, nét bút, hoàn tất và các luồng phân bổ trên Arbitrum.',
      h1: 'Chu kỳ trình diễn Cosmic Signature hoạt động như thế nào',
      summary:
        'Một chu kỳ trình diễn Cosmic Signature là khoảng thời gian của giao thức trong đó các nét bút tích lũy, thời gian biến đổi, và phân bổ Signature cuối cùng được quyết định bởi các quy tắc trên chuỗi.',
      sections: [
        {
          heading: 'Mở chu kỳ',
          body: [
            'Nét bút đầu tiên của chu kỳ phải dùng ETH và bắt đầu đồng hồ hoàn tất. Các nét bút sau cộng mức tăng hiện tại vào thời điểm hoàn tất đã lưu, kể cả sau khi hết giờ. Đồng hồ không bắt đầu lại từ thời điểm hiện tại. Bạn vẫn có thể đặt nét bút cho tới khi giao dịch hoàn tất thành công.',
            'V3 lưu tốc độ giảm chi phí CST; độ dài cửa sổ được tính từ tốc độ và mức trần. Nét bút ETH thử tăng tốc độ theo rate + floor(rate / 100), còn nét bút CST giảm theo rate - floor(rate / 101). Nếu mức tăng vi phạm điều kiện thời lượng tối thiểu, nó không được áp dụng. Nét bút CST đặt lại mức trần bằng giá trị lớn nhất giữa hai lần chi phí CST cơ sở chưa có phụ phí, mức tối thiểu đã cấu hình, và tốc độ mới nhân 180 giây. Bạn vẫn có thể đặt nét bút tiếp theo ngay lập tức.',
          ],
        },
        {
          heading: 'Hoàn tất',
          body: [
            'Người ký gần nhất là người đã đặt nét bút mới nhất trong chu kỳ. Khi đồng hồ về 0, chỉ Người ký gần nhất mới có quyền hoàn tất chu kỳ. Sau cửa sổ ưu tiên, bất kỳ ai cũng có thể hoàn tất. Người hoàn tất nhận phân bổ Signature.',
            'Hoàn tất khắc kết quả chu kỳ, cập nhật lịch sử giao thức và phân phối Dự trữ chu kỳ qua các luồng phân bổ như phân bổ Signature, phân phối neo giữ, Tinh tuyển và phân bổ Hàng hóa công.',
          ],
        },
        {
          heading: 'Khi nào chu kỳ tiếp theo mở?',
          body: [
            `Giao dịch hoàn tất chu kỳ cũng ấn định giờ mở chu kỳ tiếp theo. Thời gian chờ hiện là ${protocolFacts.currentNextCycleDelayDays} ngày. Ví dụ, nếu đồng hồ về 0 vào thứ Ba nhưng đến thứ Tư mới có người hoàn tất chu kỳ, thời gian chờ được tính từ thứ Tư.`,
            'Bạn có thể xem giờ mở dự kiến trên trang [Chu kỳ hiện tại](currentCycle). Chủ sở hữu hợp đồng có thể điều chỉnh thời gian chờ và đổi giờ mở khi chưa có nét bút đầu tiên. Trong lúc chờ, hợp đồng không nhận nét bút. Bạn vẫn có thể nhận về các phần phân bổ trước đó mà không ảnh hưởng đến giờ mở.',
            'Khi chu kỳ mở, cửa sổ hiệu chỉnh ETH bắt đầu và chi phí của nét bút đầu tiên giảm dần. Bất kỳ ai cũng có thể đặt ngay nét bút đầu tiên bằng ETH. Nếu chưa có ai đặt, chu kỳ vẫn mở. Đồng hồ hoàn tất chỉ bắt đầu đếm ngược khi có nét bút ETH đầu tiên, với đầy đủ thời lượng.',
          ],
        },
        {
          heading: 'Vì sao chu kỳ là đơn vị cốt lõi',
          body: [
            'Một chu kỳ trình diễn cho Cosmic Signature một nhịp điệu công khai lặp lại được. Thay vì những hành động rời rạc không bối cảnh, mỗi nét bút thuộc về một chu kỳ có trạng thái mở, thời gian biến đổi, chi phí hiện tại, lịch sử tham gia, cửa sổ hoàn tất và kết quả phân bổ.',
            'Cấu trúc này quan trọng cho việc xác minh. Người đọc có thể xem chu kỳ hiện tại khi nó đang diễn ra, rồi quay lại sau để so sánh các bản ghi phân bổ đã hoàn tất, đầu ra phòng trưng bày và thống kê. Số chu kỳ trở thành cầu nối giữa việc tham gia trực tiếp và bản ghi lịch sử.',
          ],
        },
        {
          heading: 'Điều gì thay đổi trong một chu kỳ',
          body: [
            'Chi phí nét bút, thời điểm hoàn tất chu kỳ, CST tham gia, sổ sách Hàng hóa công và địa chỉ của Người ký gần nhất đều có thể thay đổi khi chu kỳ tiến triển. Những thay đổi này được giao thức ghi lại và hiển thị trên các trang ứng dụng như Chu kỳ hiện tại, Thống kê, Người nhận phân bổ và Thay đổi điều phối.',
            'Khi một chu kỳ hoàn tất, giao thức ngừng coi nó là trạng thái trực tiếp và bắt đầu coi nó là lịch sử. Signature cuối cùng, bản ghi người nhận, các lần nhận về phân bổ, NFT đính kèm và đóng góp hàng hóa công trở thành một phần của kho lưu trữ công khai mà những người tham gia tương lai có thể kiểm tra.',
          ],
        },
      ],
    },
    'how-gestures-work': {
      cardTitle: 'Nét bút vận hành thế nào',
      cardDescription:
        'Một nét bút ETH hay CST tốn bao nhiêu, ghi lại gì và kéo dài đồng hồ ra sao.',
      title: 'Nét bút vận hành thế nào trong Cosmic Signature | Cosmic Signature',
      description:
        'Hiểu về nét bút ETH, nét bút CST, chi phí nét bút, CST tham gia và cách nét bút định hình mỗi chu kỳ trình diễn Cosmic Signature.',
      h1: 'Nét bút vận hành thế nào trong Cosmic Signature',
      summary:
        'Nét bút là hành động bạn thực hiện trên chuỗi trong Cosmic Signature. Khi đặt nét bút bằng ETH hoặc CST, bạn để lại dấu ấn trên tác phẩm và trở thành Người ký gần nhất trong chu kỳ trình diễn hiện tại.',
      sections: [
        {
          heading: 'Một nét bút làm gì',
          body: [
            'Trong V3, Người ký gần nhất chỉ nhận toàn bộ CST tham gia cho thời gian giữ vị trí khi có nét bút tiếp theo. Số lượng tăng tuyến tính theo thời gian giữa hai nét bút. Cả hai nét bút có thể đến từ cùng một địa chỉ. Nét bút đầu tiên và việc hoàn tất chu kỳ đều không tạo CST tham gia.',
            'ETH và CST có quy tắc chi phí cơ sở riêng. Khi chu kỳ mở, chi phí ETH giảm trong cửa sổ hiệu chỉnh; mỗi nét bút ETH nâng chi phí cơ sở tiếp theo. Chi phí CST giảm theo tốc độ lưu trên chuỗi. Gần hạn hoàn tất, cả hai chi phí có phụ phí cuối chu kỳ, nhưng phụ phí không nâng chi phí cơ sở tiếp theo hay trọng số Tinh tuyển.',
          ],
        },
        {
          heading: 'Đính kèm Random Walk NFT',
          body: [
            'ETH và CST có quy tắc chi phí cơ sở riêng. Khi chu kỳ mở, chi phí ETH giảm trong cửa sổ hiệu chỉnh; mỗi nét bút ETH nâng chi phí cơ sở tiếp theo. Chi phí CST giảm theo tốc độ lưu trên chuỗi. Gần hạn hoàn tất, cả hai chi phí có phụ phí cuối chu kỳ, nhưng phụ phí không nâng chi phí cơ sở tiếp theo hay trọng số Tinh tuyển.',
            'V3 lưu tốc độ giảm chi phí CST; độ dài cửa sổ được tính từ tốc độ và mức trần. Nét bút ETH thử tăng tốc độ theo rate + floor(rate / 100), còn nét bút CST giảm theo rate - floor(rate / 101). Nếu mức tăng vi phạm điều kiện thời lượng tối thiểu, nó không được áp dụng. Nét bút CST đặt lại mức trần bằng giá trị lớn nhất giữa hai lần chi phí CST cơ sở chưa có phụ phí, mức tối thiểu đã cấu hình, và tốc độ mới nhân 180 giây. Bạn vẫn có thể đặt nét bút tiếp theo ngay lập tức.',
          ],
        },
        {
          heading: 'Nét bút như những tín hiệu công khai',
          body: [
            'Mỗi nét bút để lại dấu ấn của bạn trong chu kỳ trình diễn. Giao thức ghi lại nét bút trên chuỗi và bạn trở thành Người ký gần nhất. Nếu đặt nét bút bằng CST, bạn còn là Người ký bằng CST gần nhất cho tới khi có nét bút CST tiếp theo. Nét bút ETH không làm thay đổi vai trò thứ hai này.',
            'Vì nét bút nằm trên chuỗi, ứng dụng có thể hiển thị chúng nhiều hơn là các sự kiện giao diện. Chúng có thể được nối với địa chỉ người tham gia, thời điểm, CST tham gia, token đính kèm, các lần kéo dài chu kỳ và lịch sử phân bổ sau đó, giúp giải thích một chu kỳ đã kết thúc ra sao.',
          ],
        },
        {
          heading: 'Bối cảnh ETH, CST và RandomWalk',
          body: [
            'Nét bút ETH và nét bút CST đóng những vai trò liên quan nhưng tách biệt. Nét bút ETH góp vào Dự trữ chu kỳ, còn nét bút CST biểu thị sự tham gia thông qua token của giao thức. Ứng dụng ghi nhãn cả hai luồng để người tham gia hiểu tài sản nào đang được dùng và nó ảnh hưởng thế nào đến chu kỳ hiện tại.',
            'Đính kèm RandomWalk NFT thêm một lớp bối cảnh công khai khác. Một RandomWalk NFT chưa sử dụng có thể được đính kèm để giảm chi phí nét bút một lần, và các RandomWalk NFT đã sử dụng được liệt kê riêng để bản ghi công khai vẫn dễ hiểu sau khi thời điểm tham gia đã qua.',
          ],
        },
      ],
    },
    'three-body-nft-art': {
      cardTitle: 'Nghệ thuật ba vật thể',
      cardDescription: 'Cách seed trên chuỗi và vật lý ba vật thể luôn cho ra cùng một tác phẩm.',
      title: 'Cosmic Signature tạo ra nghệ thuật NFT ba vật thể như thế nào | Cosmic Signature',
      description:
        'Giải thích kỹ thuật về tác phẩm Cosmic Signature NFT tất định được tạo từ seed trên chuỗi và vật lý ba vật thể.',
      h1: 'Cosmic Signature tạo ra nghệ thuật NFT ba vật thể như thế nào',
      summary:
        'Cosmic Signature NFT là tác phẩm tất định được tạo từ seed trên chuỗi và một quy trình kết xuất vật lý ba vật thể có thể tái tạo.',
      sections: [
        {
          heading: 'Từ seed trên chuỗi đến bản kết xuất tất định',
          body: [
            'Seed của NFT được lưu trên chuỗi, còn hình ảnh và video được tạo ngoài chuỗi. Tái tạo cần cùng seed, đúng phiên bản và cấu hình bộ kết xuất, cùng công cụ tương thích. Chỉ có cùng seed không bảo đảm kết quả giống nhau giữa các phiên bản.',
            'Quy trình nghệ thuật mô phỏng ba thiên thể dưới lực hấp dẫn Newton. Các quỹ đạo hỗn độn trở thành những vệt quỹ đạo quang phổ, tạo nên một bản sắc thị giác dễ nhận ra cho giao thức.',
          ],
        },
        {
          heading: 'Mở và có thể tái tạo',
          body: [
            'Seed của NFT được lưu trên chuỗi, còn hình ảnh và video được tạo ngoài chuỗi. Tái tạo cần cùng seed, đúng phiên bản và cấu hình bộ kết xuất, cùng công cụ tương thích. Chỉ có cùng seed không bảo đảm kết quả giống nhau giữa các phiên bản.',
            'Tác phẩm được công bố theo CC0, đưa cả phần hình ảnh và kỹ thuật đến gần với phạm vi công cộng.',
          ],
        },
        {
          heading: 'Vì sao tính tất định quan trọng với nghệ thuật',
          body: [
            'Seed của NFT được lưu trên chuỗi, còn hình ảnh và video được tạo ngoài chuỗi. Tái tạo cần cùng seed, đúng phiên bản và cấu hình bộ kết xuất, cùng công cụ tương thích. Chỉ có cùng seed không bảo đảm kết quả giống nhau giữa các phiên bản.',
            'Một quy trình tất định cho phép nhà sưu tầm, lập trình viên và nhà nghiên cứu xác minh rằng hình ảnh Signature tương ứng với seed và mã kết xuất. Đó là lý do trang mã nguồn, phòng trưng bày, trang chi tiết token và trang hợp đồng cùng kể một câu chuyện tin cậy.',
          ],
        },
        {
          heading: 'Từ lịch sử chu kỳ đến bản sắc thị giác',
          body: [
            'Signature cuối cùng không phải trang trí ngẫu nhiên. Nó là điểm kết thị giác của một chu kỳ trình diễn, với lịch sử chu kỳ cung cấp bối cảnh văn hóa và giao thức xoay quanh hình ảnh. Tác phẩm trở thành dấu mốc hữu hình của một quy trình công khai đã hoàn thành.',
            'Tác phẩm gắn liền với chu kỳ đã tạo ra nó. Từ trang token, bạn có thể xem seed, đặc tính, lịch sử chu kỳ và mã nguồn dùng để tái tạo hình ảnh.',
          ],
        },
      ],
    },
    'cosmic-signature-on-arbitrum': {
      cardTitle: 'Giao thức trên Arbitrum',
      cardDescription: 'Vì sao giao thức chạy trên Arbitrum, mạng Layer 2 của Ethereum.',
      title: 'Cosmic Signature trên Arbitrum | Cosmic Signature',
      description:
        'Vì sao Cosmic Signature chạy trên Arbitrum và cách giao thức dùng hạ tầng Layer 2 của Ethereum cho nghệ thuật trên chuỗi.',
      h1: 'Cosmic Signature trên Arbitrum',
      summary:
        'Cosmic Signature chạy trên Arbitrum để nét bút, chu kỳ, bản ghi NFT và phân bổ có thể được xử lý trên một mạng Layer 2 của Ethereum.',
      sections: [
        {
          heading: 'Vì sao là Arbitrum',
          body: [
            'Arbitrum cung cấp việc thực thi chi phí thấp hơn trong khi vẫn gắn với tính bảo mật của Ethereum. Điều đó quan trọng với một giao thức mà người tham gia có thể đặt nét bút lặp lại và kiểm tra trạng thái công khai.',
            'Dữ liệu trong ứng dụng, thống kê và phòng trưng bày đều liên kết với hoạt động trên Arbitrum, giúp bạn kiểm tra nguồn gốc của từng bản ghi.',
          ],
        },
        {
          heading: 'Vì sao bối cảnh chuỗi được hiển thị rõ',
          body: [
            'Cosmic Signature nêu rõ Arbitrum xuyên suốt ứng dụng vì bối cảnh chuỗi là một phần của bản sắc giao thức. Nét bút, bản ghi chu kỳ, địa chỉ hợp đồng, CST, quyền sở hữu NFT và các lần nhận về phân bổ đều cần một tham chiếu mạng cụ thể để có thể kiểm tra độc lập.',
            '[Trang hợp đồng](contracts) cung cấp địa chỉ triển khai; [trang thống kê](statistics) tổng hợp hoạt động trên mạng. Hai nguồn này giúp bạn đối chiếu cơ chế được mô tả với dữ liệu thực tế.',
          ],
        },
        {
          heading: 'Cách các trang ứng dụng nối với bản ghi Arbitrum',
          body: [
            'Các trang ứng dụng dịch bản ghi thô từ chuỗi và API sang ngôn ngữ giao thức dễ đọc. Trang phân bổ giải thích người nhận và kết quả chu kỳ; trang neo giữ giải thích các cam kết token; trang hàng hóa công giải thích dòng đóng góp và nhận về; phòng trưng bày giải thích đầu ra token.',
            'Bạn có thể xem các trang này mà không cần ví để tìm hiểu hoạt động của giao thức và kiểm tra những dữ liệu do hợp đồng ghi nhận.',
          ],
        },
      ],
    },
    'contracts-security-verification': {
      cardTitle: 'Hợp đồng và xác minh',
      cardDescription: 'Nơi tìm hợp đồng và mã nguồn, và cách bạn tự xác minh chúng.',
      title: 'Hợp đồng, bảo mật và xác minh của Cosmic Signature | Cosmic Signature',
      description:
        'Tra cứu hợp đồng thông minh, mã nguồn, xác minh và bối cảnh bảo mật của giao thức Cosmic Signature trên Arbitrum.',
      h1: 'Hợp đồng, bảo mật và xác minh của Cosmic Signature',
      summary:
        'Cosmic Signature vận hành trên một nhóm nhỏ hợp đồng trên Arbitrum One. Hướng dẫn này nêu các hợp đồng cốt lõi, chỉ cách bạn tự kiểm tra bất kỳ hợp đồng nào và cho biết cuộc kiểm toán độc lập đã bao quát những gì.',
      sections: [
        {
          heading: 'Các hợp đồng đứng sau giao thức',
          body: [
            'Cosmic Signature vận hành trên Arbitrum One, Chain ID 42161. Mọi nét bút, chu kỳ và phân bổ đều đi qua một hợp đồng duy nhất là Giao thức Cosmic Signature, được triển khai dưới dạng proxy có thể nâng cấp: địa chỉ của nó giữ nguyên, còn logic nằm trong hợp đồng triển khai mà proxy trỏ tới. CST, hai bộ sưu tập NFT và Hội đồng Vũ trụ đều có địa chỉ riêng.',
            '[Trang hợp đồng](contracts) là danh sách địa chỉ chính thức duy nhất, gồm cả các kho và ví. Hãy coi mọi địa chỉ khác tự nhận là Cosmic Signature là không chính thức.',
          ],
        },
        {
          heading: 'Tự kiểm tra một hợp đồng',
          body: ['Không bước nào cần đến ví.'],
          steps: [
            'Mở địa chỉ từ [trang hợp đồng](contracts) trên [Arbiscan](explorer) và xác nhận mạng là Arbitrum One, không phải mạng thử nghiệm.',
            'Bản triển khai hiện tại của giao thức là V3. Hãy đối chiếu địa chỉ triển khai với ô EIP-1967 của proxy. Việc xác minh công khai mã nguồn V3 chưa được xác nhận; xác minh V2 trước đây không áp dụng cho bản triển khai mới. [kho mã hợp đồng công khai](contractsRepository), [Sourcify](sourcify).',
            'Với hợp đồng giao thức, mở Read as Proxy: hợp đồng triển khai được nêu ở đó phải trùng với địa chỉ hợp đồng triển khai trên trang hợp đồng.',
            'Chọn một bản ghi trong ứng dụng, chẳng hạn một nét bút hay một khoản phân bổ, rồi tìm đúng giao dịch đó trong các giao dịch của hợp đồng trên trình khám phá khối.',
          ],
        },
        {
          heading: 'Những gì đã được kiểm toán',
          body: [
            `Cuối năm 2025, Hacken đã rà soát các hợp đồng đang vận hành: giao thức cốt lõi điều hành mỗi chu kỳ, token CST, cả hai bộ sưu tập NFT, các ví neo giữ, cùng các hợp đồng quản lý ví và hệ thống. [Báo cáo](hackenReport) công bố vào tháng 1 năm 2026 liệt kê ${AUDIT_FINDINGS_TOTAL} phát hiện, không có phát hiện nào ở mức nghiêm trọng hay cao, và ${HACKEN_AUDIT.invariants.held} trên ${HACKEN_AUDIT.invariants.tested} bất biến mà Hacken kiểm thử fuzz đã giữ vững.`,
            'Kho mã hợp đồng còn có đặc tả Certora Prover, cấu hình Solidity SMTChecker, phân tích tĩnh Slither và bộ kiểm thử, mỗi mục đều có liên kết từ [trang kiểm toán](audits). Chúng chỉ chứng minh hoặc kiểm thử các thuộc tính mà chúng nêu, không hơn.',
            'Bản kiểm toán công khai áp dụng cho phiên bản hợp đồng lịch sử đã được xem xét. Nó không phải kiểm toán độc lập mọi thay đổi V2 hoặc V3 sau đó. Xác minh mã nguồn trùng với mã triển khai cũng không phải đánh giá bảo mật. Nguồn tham khảo: [công bố rủi ro](riskDisclosures).',
          ],
        },
      ],
    },
    'cst-token-and-cosmic-council': {
      cardTitle: 'CST và Hội đồng Vũ trụ',
      cardDescription: 'CST là gì, được khắc ra sao và người nắm giữ điều phối giao thức thế nào.',
      title: 'CST và Hội đồng Vũ trụ | Cosmic Signature',
      description:
        'Tìm hiểu token CST liên hệ thế nào với nét bút, điều phối giao thức và Hội đồng Vũ trụ.',
      h1: 'CST và Hội đồng Vũ trụ',
      summary:
        'CST là token ERC-20 của Cosmic Signature, được khắc qua việc tham gia và dùng để điều phối giao thức thông qua Hội đồng Vũ trụ.',
      sections: [
        {
          heading: 'CST trong giao thức',
          body: [
            'Nét bút có thể khắc CST tham gia, và CST cũng có thể dùng làm phương thức thanh toán thay thế cho nét bút thông qua cửa sổ hiệu chỉnh riêng của nó. CST chi cho một nét bút được đốt \u2014 loại bỏ vĩnh viễn khỏi nguồn cung \u2014 thay vì gom vào quỹ.',
            'Trong V3, Người ký gần nhất chỉ nhận toàn bộ CST tham gia cho thời gian giữ vị trí khi có nét bút tiếp theo. Số lượng tăng tuyến tính theo thời gian giữa hai nét bút. Cả hai nét bút có thể đến từ cùng một địa chỉ. Nét bút đầu tiên và việc hoàn tất chu kỳ đều không tạo CST tham gia.',
            'CST biểu thị trọng số điều phối trong Hội đồng Vũ trụ sau khi được ủy quyền (người nắm giữ có thể ủy quyền cho chính mình), nơi những người tham gia điều phối các thay đổi của giao thức theo quy tắc trên chuỗi.',
          ],
        },
        {
          heading: 'Vai trò của CST',
          body: [
            'CST là một phần của lớp tham gia và điều phối trong Cosmic Signature. Nó có thể được khắc qua nét bút, dùng cho nét bút CST và dùng để biểu thị trọng số điều phối trong Hội đồng Vũ trụ. Điều đó khiến nó là một token của giao thức, không phải một quyền sở hữu vốn.',
            'Trong ứng dụng, CST dùng để thanh toán nét bút và thể hiện trọng số điều phối. Những chức năng này mô tả vai trò của token trong giao thức, không dự đoán giá trị tương lai của token.',
          ],
        },
        {
          heading: 'Bản ghi điều phối',
          body: [
            'Hội đồng Vũ trụ cho người nắm giữ CST một cách để điều phối các thay đổi của giao thức theo quy tắc trên chuỗi. Trang Thay đổi điều phối và các trang ứng dụng liên quan hiển thị lịch sử thay đổi tham số để người đọc hiểu giao thức tiến hóa ra sao.',
            'CST có thể dùng để đặt nét bút hoặc, sau khi ủy quyền, làm Trọng số Điều phối trong Hội đồng Vũ trụ. Hội đồng chỉ quản lý tài sản và quyền mà mình thực sự nắm giữ. Hiện Hội đồng không sở hữu giao thức chính; chuyển giao hoặc từ bỏ quyền cần các thao tác riêng trên chuỗi.',
          ],
        },
      ],
    },
    'anchoring-nfts': {
      cardTitle: 'Neo giữ NFT',
      cardDescription:
        'Cách NFT được neo giữ chia phân phối neo giữ của mỗi chu kỳ, và quy tắc gỡ neo.',
      title: 'Neo giữ Cosmic Signature NFT | Cosmic Signature',
      description:
        'Cách neo giữ vận hành với Cosmic Signature NFT, phân phối neo giữ ETH và diện Tinh tuyển của Random Walk NFT.',
      h1: 'Neo giữ Cosmic Signature NFT',
      summary:
        'Neo giữ nối NFT trở lại với giao thức: Cosmic Signature NFT nhận phân phối neo giữ ETH, còn RandomWalk NFT thuộc diện Tinh tuyển NFT neo giữ.',
      sections: [
        {
          heading: 'Phân phối neo giữ',
          body: [
            'Cosmic Signature NFT có thể được neo giữ với giao thức. Cosmic Signature NFT đang neo giữ chia sẻ phân phối neo giữ ETH của một chu kỳ theo quy tắc giao thức, và ETH tích lũy được nhận về khi gỡ neo.',
            'Random Walk NFT có vai trò neo giữ riêng để thuộc diện Tinh tuyển NFT neo giữ; chúng không nhận phân phối neo giữ ETH.',
            'Mỗi NFT \u2014 Cosmic Signature hay Random Walk \u2014 chỉ được neo giữ đúng một lần. Gỡ neo trả lại NFT cùng mọi khoản phân phối đã tích lũy, nhưng NFT đó không bao giờ có thể neo giữ lại.',
          ],
        },
        {
          heading: 'Neo giữ công khai điều gì',
          body: [
            'Neo giữ nối một NFT trở lại với giao thức sau khi nó đã được khắc hoặc được sở hữu. Các trang neo giữ công khai hiển thị thao tác neo giữ và gỡ neo, số token đang neo giữ, bản ghi phân phối và hoạt động RandomWalk NFT liên quan.',
            'Lịch sử neo giữ là dữ liệu công khai. Bạn có thể kiểm tra thao tác, NFT liên quan và khoản phân phối mà không cần kết nối ví.',
          ],
        },
        {
          heading: 'Vai trò của Cosmic Signature và RandomWalk',
          body: [
            'Cosmic Signature NFT và RandomWalk NFT có bối cảnh neo giữ khác nhau. Cosmic Signature NFT gắn với phân phối neo giữ ETH, còn RandomWalk NFT có thể gắn với diện được chọn và mức giảm chi phí nét bút ETH một lần tùy theo trạng thái của chúng.',
            'Trước khi neo giữ, hãy kiểm tra loại NFT và trạng thái của token. Trang thống kê, phòng trưng bày và chu kỳ hiện tại cung cấp thông tin để đối chiếu.',
          ],
        },
      ],
    },
    'protocol-guild-public-goods': {
      cardTitle: 'Hàng hóa công và Protocol Guild',
      cardDescription:
        'Cách một phần Dự trữ chu kỳ đến với những người đóng góp cốt lõi cho Ethereum.',
      title: 'Cosmic Signature và hàng hóa công của Ethereum | Cosmic Signature',
      description:
        'Cách Cosmic Signature chuyển một phần phân bổ hàng hóa công đến Protocol Guild, cơ chế tài trợ cho những người đóng góp cốt lõi cho Ethereum.',
      h1: 'Cosmic Signature và hàng hóa công của Ethereum',
      summary:
        'Phần này vào Kho Hàng hóa công. Bất kỳ ai cũng có thể dùng một giao dịch riêng để chuyển số dư kho tới đơn vị thụ hưởng hiện tại là Protocol Guild.',
      sections: [
        {
          heading: 'Phân bổ cho Protocol Guild',
          body: [
            `Khi hoàn tất, giao thức thử chuyển ${protocolFacts.publicGoodsPercentage}% Dự trữ chu kỳ vào Kho Hàng hóa công. Sau đó bất kỳ ai cũng có thể dùng một giao dịch riêng để chuyển số dư kho tới đơn vị thụ hưởng hiện tại là Protocol Guild. Chủ sở hữu có thể thay đổi đơn vị thụ hưởng. Nếu chuyển từ giao thức vào kho thất bại, phần này có thể ở lại dự trữ mà không hủy hoàn tất.`,
            'Phân bổ Hàng hóa công là một phần trong cơ chế của giao thức. Lịch sử đóng góp và chuyển khoản giúp bạn kiểm tra phần dự trữ được dành cho mục đích này.',
          ],
        },
        {
          heading: 'Vì sao hàng hóa công là một phần của giao thức',
          body: [
            'Phần này vào Kho Hàng hóa công. Bất kỳ ai cũng có thể dùng một giao dịch riêng để chuyển số dư kho tới đơn vị thụ hưởng hiện tại là Protocol Guild.',
            'Điều này cho các trang hàng hóa công một nhiệm vụ cụ thể: hiển thị bản ghi đóng góp, bản ghi nhận về, bối cảnh đơn vị thụ hưởng và mối quan hệ giữa việc tham gia chu kỳ và sự hỗ trợ hệ sinh thái Ethereum.',
          ],
        },
        {
          heading: 'Cách xác minh dòng hàng hóa công',
          body: [
            'Dùng các trang đóng góp hàng hóa công để xem số đã nạp và trang nhận về để xem các khoản được chuyển từ kho. Dùng trang hợp đồng để xem địa chỉ và trang thống kê để có bối cảnh tổng hợp.',
            'Các bản ghi cho thấy số ETH đã chuyển và địa chỉ nhận. Chúng không tự xác lập cách xử lý thuế hay địa vị pháp lý đặc biệt; hãy đọc thêm điều khoản và công bố rủi ro.',
          ],
        },
      ],
    },
    'collecting-and-trading-cosmic-signature': {
      cardTitle: 'Sưu tầm và giao dịch',
      cardDescription: 'Nơi giao dịch NFT và CST, và những gì bạn nên kiểm tra trước.',
      title: 'Sưu tầm và giao dịch Cosmic Signature NFT và CST | Cosmic Signature',
      description:
        'Nơi các tài sản Cosmic Signature được giao dịch: sàn NFT không thu phí Axiom Zero, hoán đổi CST trên Uniswap tại Arbitrum và thị trường dự đoán Chaos Zero cho các chu kỳ.',
      h1: 'Sưu tầm và giao dịch Cosmic Signature',
      summary:
        'Cosmic Signature NFT được giao dịch trên Axiom Zero, sàn không thu phí dành cho nghệ thuật tạo sinh ra mắt công bằng trên Arbitrum. CST được giao dịch trên Uniswap, và Chaos Zero vận hành một thị trường dự đoán cho mỗi chu kỳ trình diễn.',
      sections: [
        {
          heading: 'Các tài sản được giao dịch ở đâu',
          body: [
            'Cosmic Signature NFT là token ERC-721 tiêu chuẩn trên Arbitrum, và sàn chính của chúng là Axiom Zero. Axiom Zero được xây cho nghệ thuật tạo sinh ra mắt công bằng: không thu phí nền tảng, niêm yết và giao dịch bán được thanh toán trực tiếp trên chuỗi trong một giao dịch duy nhất, và người bán nhận trọn số tiền bán. Sàn liệt kê cả hai bộ sưu tập của Axiom Zero \u2014 Cosmic Signature và Random Walk \u2014 và đọc mọi mức giá hiển thị thẳng từ các hợp đồng sàn đã xác minh.',
            'CST là token ERC-20 tiêu chuẩn và được giao dịch trên Uniswap tại Arbitrum. Vì cả hai tài sản đều theo các tiêu chuẩn token mở, bất kỳ sàn hay nơi trao đổi nào trên Arbitrum hỗ trợ ERC-721 hoặc ERC-20 cũng có thể xử lý chúng; luôn đối chiếu địa chỉ hợp đồng với trang hợp đồng chính thức trước khi giao dịch.',
          ],
        },
        {
          heading: 'Thị trường dự đoán Chaos Zero',
          body: chaosZeroParagraphs,
        },
        {
          heading: 'Trạng thái neo giữ và bối cảnh sưu tầm',
          body: [
            'Neo giữ cho Cosmic Signature và Random Walk NFT một thuộc tính thứ hai có ý nghĩa với thị trường ngoài chính tác phẩm. Mỗi NFT chỉ có thể được neo giữ với giao thức đúng một lần, và gỡ neo chấm dứt vĩnh viễn diện đó. Vì vậy một token chưa từng neo giữ vẫn giữ nguyên lựa chọn neo giữ một lần cho chủ sở hữu kế tiếp, đó là lý do nhà sưu tầm thường coi trọng trạng thái này.',
            'Axiom Zero đọc trạng thái neo giữ trực tiếp từ các hợp đồng neo giữ và ghi nhãn mỗi token là chưa từng neo giữ hoặc đã neo giữ, và mỗi bộ sưu tập có thể lọc theo trạng thái đó. Điều này giữ cho mô tả của sàn về một token nhất quán với các bản ghi neo giữ trên chuỗi mà chính ứng dụng hiển thị.',
          ],
        },
        {
          heading: 'Cách xác minh địa điểm và địa chỉ',
          body: [
            'Trước khi giao dịch, hãy xác nhận địa chỉ hợp đồng chính thức trên trang hợp đồng trong ứng dụng và so sánh với bộ sưu tập hoặc cặp token bạn đang xem trên sàn hay nơi trao đổi. Cosmic Signature liên kết các địa điểm trong hệ sinh thái \u2014 Axiom Zero, Chaos Zero và Uniswap \u2014 từ đầu trang, chân trang và sơ đồ trang của ứng dụng để luôn có một lộ trình điều hướng chính thức đến đúng đích.',
            'Hãy đối chiếu địa chỉ CST với địa chỉ hợp đồng token đã công bố. Hợp đồng xác định kết quả đọc trực tiếp số liệu chu kỳ từ Cosmic Signature trên Arbitrum.',
          ],
        },
      ],
    },
    // lexicon-allow-start: explicit denial language for crawler and compliance clarity.
    'not-a-lottery-not-an-investment': {
      cardTitle: 'Những gì giao thức không phải',
      cardDescription: 'Những gì giao thức không phải, và vì sao khác biệt đó quan trọng.',
      title: 'Cosmic Signature có phải là xổ số, sòng bạc hay đầu tư? | Cosmic Signature',
      description:
        'Cosmic Signature là giao thức nghệ thuật tạo sinh trên chuỗi, không phải xổ số, sòng bạc, sản phẩm cờ bạc hay sản phẩm đầu tư.',
      h1: 'Cosmic Signature có phải là xổ số, sòng bạc hay đầu tư?',
      summary:
        'Cosmic Signature là giao thức nghệ thuật tạo sinh trên chuỗi. Đây không phải xổ số, sòng bạc, sản phẩm cờ bạc hay sản phẩm đầu tư.',
      sections: [
        {
          heading: 'Giải thích bằng ngôn ngữ giản dị',
          body: [
            'Người tham gia đặt nét bút trong các chu kỳ trình diễn. Giao thức phân phối phân bổ qua các luồng đã định nghĩa khi một chu kỳ hoàn tất. Không có nhà cái, không có người chia bài và không có cược.',
            'CST biểu thị sự tham gia và trọng số điều phối trong giao thức. Nó không phải cổ phần, quyền hưởng lợi nhuận, cổ tức hay hợp đồng đầu tư. Cosmic Signature không đưa ra cam kết nào về giá token hay diễn biến thị trường tương lai.',
          ],
        },
        {
          heading: 'Vì sao lời phủ nhận được nêu rõ',
          body: [
            'Các khái niệm được phân biệt rõ để người tham gia hiểu đúng bản chất giao thức. Cosmic Signature mô tả hoạt động nghệ thuật và phân bổ theo quy tắc, không chào mời như sản phẩm cờ bạc, sòng bạc hay đầu tư.',
            'Định nghĩa khẳng định vẫn là điểm tựa: Cosmic Signature là giao thức nghệ thuật tạo sinh trên chuỗi. Người tham gia đặt nét bút, chu kỳ hoàn tất, tác phẩm tất định được khắc, và phân bổ tuân theo các quy tắc công khai của giao thức.',
          ],
        },
        {
          heading: 'Cách đọc ngôn ngữ phân bổ',
          body: [
            'Ngôn ngữ phân bổ mô tả các phân phối của giao thức sau khi một chu kỳ hoàn tất. Nó không mô tả quyền hưởng lợi nhuận, quyền hưởng cổ tức, cổ phần hay lợi nhuận tài chính được hứa hẹn. Nên đọc công bố rủi ro và điều khoản trước khi tham gia.',
            'Bạn có thể đọc các giải thích và công bố rủi ro mà không cần kết nối ví. Hãy xem kỹ trước khi ký giao dịch.',
          ],
        },
      ],
    },
    // lexicon-allow-end
  },
} satisfies LearnText;
