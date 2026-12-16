from pathlib import Path
import sys,csv,json,random,math,shutil,zipfile
from collections import Counter
from itertools import permutations
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle,FancyArrowPatch
from PIL import Image,ImageDraw,ImageFont
root=Path.cwd();out=root/'deliverables/Bo_bieu_do_bao_cao';out.mkdir(parents=True,exist_ok=True)
plt.rcParams.update({'font.family':'Times New Roman','font.size':14,'axes.spines.top':False,'axes.spines.right':False,'axes.labelsize':14,'legend.fontsize':12,'savefig.facecolor':'white'})
blue='#236a8c';orange='#ad6036';grey='#6a7480'
metadata=[]
def save(fig,id,title,place,caption,explain,source,priority='Nên chèn'):
 fig.tight_layout();fig.savefig(out/f'{id}.png',dpi=350,bbox_inches='tight');fig.savefig(out/f'{id}.svg',bbox_inches='tight');plt.close(fig)
 metadata.append(dict(id=id,title=title,place=place,caption=caption,explain=explain,source=source,priority=priority))
# 01
f,a=plt.subplots(figsize=(8,4.7));states=[[1,2,3,4],[1,4,3,2],[3,4,1,2],[3,4,1,2]]
for r,state in enumerate(states):
 y=3-r
 a.text(-1.2,y+.32,['Ban đầu','Đổi 4 ↔ 2','Đổi 3 ↔ 1','Đổi 2 ↔ 2'][r],ha='right',va='center')
 for c,q in enumerate(state):
  active=(r==1 and c in [1,3]) or (r==2 and c in [0,2]) or (r==3 and c==1)
  a.add_patch(Rectangle((c*1.35,y),1.1,.65,facecolor='#bddde7' if active else '#f0f2f4',edgecolor='#666666'));a.text(c*1.35+.55,y+.325,f'Q{q}',ha='center',va='center',fontsize=16)
for c in range(4):a.text(c*1.35+.55,4,f'Vị trí {c+1}',ha='center')
a.text(1.7,-.55,'Ô xanh: vị trí được chọn để đổi trong lượt đó.',ha='center',fontsize=13)
a.set_xlim(-3,5.4);a.set_ylim(-.8,4.35);a.axis('off')
save(f,'01_Fisher_Yates','Các bước xáo bốn câu','Chương 2 → I. Sinh hoán vị và mất thứ tự → 1. Thuật toán Fisher–Yates; sau đoạn mô tả các lượt đổi chỗ.','Các bước xáo bốn câu bằng Fisher–Yates.','Thuật toán xét từ phải sang trái. Sau khi đổi vị trí 4 với 2, vị trí 4 được cố định. Lượt tiếp theo chỉ chọn trong ba vị trí đầu. Đổi một vị trí với chính nó vẫn là một lựa chọn hợp lệ. Kết quả cuối là Q3, Q4, Q1, Q2.','Ví dụ minh họa do nhóm xây dựng; các lượt đổi được ấn định để giải thích thuật toán.')
# 02
codes=np.array([[3,4,1,2],[4,1,2,3],[1,2,3,4],[2,3,4,1]]);dist=(codes[:,None,:]!=codes[None,:,:]).sum(axis=2)
f,a=plt.subplots(figsize=(7,4.5));im=a.imshow(dist,cmap='Blues',vmin=0,vmax=4)
a.set_xticks(range(4),['101','102','103','104']);a.set_yticks(range(4),['101','102','103','104']);a.set_xlabel('Mã đề');a.set_ylabel('Mã đề')
for i in range(4):
 for j in range(4):a.text(j,i,str(dist[i,j]),ha='center',va='center',color='white' if dist[i,j] else 'black',fontsize=17)
f.colorbar(im,ax=a,ticks=range(5),shrink=.85,label='Số vị trí khác nhau')
save(f,'02_Khoang_cach_Hamming','Ma trận khoảng cách Hamming','Chương 2 → III. Xây dựng bộ mã và đánh giá khoảng cách → 1. Phép dịch vòng và tìm kiếm tham lam; ngay sau ví dụ tạo mã.','Ma trận khoảng cách Hamming của bốn mã dịch vòng.','Ô tại hàng 101, cột 102 bằng 4 vì hai mã khác nhau ở cả bốn vị trí. Các ô trên đường chéo bằng 0. Mọi ô ngoài đường chéo đều bằng 4, nên khoảng cách nhỏ nhất của bộ mã là 4.','Tính trực tiếp từ bộ mã 101–104 trong ví dụ của báo cáo; không phải số liệu N3.')
# 03 use checked original charts, export svg not possible from png so recreate
f,a=plt.subplots(figsize=(7.5,4.5));colors={101:'#e6c673',102:'#a9d8e8',103:'#b8d5b0',104:'#d4b9de'}
for r,row in enumerate([[104,102,103],[103,101,None]]):
 for c,v in enumerate(row):
  x=c*1.65;y=1.4-r*1.4;a.add_patch(Rectangle((x,y),1.35,1,facecolor=colors[v] if v else '#eeeeee',edgecolor='#444444',hatch=None if v else '///'));a.text(x+.675,y+.5,str(v) if v else 'Ghế hỏng',ha='center',va='center')
for c in range(3):a.text(c*1.65+.675,2.65,f'Cột {c+1}',ha='center')
for r in range(2):a.text(-.25,1.9-r*1.4,f'Hàng {r+1}',ha='right',va='center')
a.add_patch(Rectangle((-.1,-.1),3.2,2.6,fill=False,edgecolor='#9a3a24',linewidth=2,linestyle='--'));a.text(1.5,-.48,'Khối nét đứt: 4 ghế đôi một xung đột.',ha='center');a.set_xlim(-1.05,4.9);a.set_ylim(-.75,2.95);a.axis('off')
save(f,'03_So_do_ghe','Sơ đồ ghế và clique','Chương 2 → IV. Gán mã đề theo sơ đồ phòng thi → 3. Cận dưới và độ cân bằng; sau lập luận đếm ghế trong khối.','Một phương án gán mã cho phòng 2 × 3 có một ghế hỏng, với ρ = 1.','Bốn ghế trong khối nét đứt đôi một xung đột nên phải nhận bốn mã khác nhau. Hai ghế cùng mã 103 lệch nhau hai cột nên không xung đột. Phương án dùng bốn mã, bằng cận dưới clique, nên tối ưu về số mã. Đây là một phương án hợp lệ, không khẳng định thứ tự chạy cụ thể của DSATUR.','Ví dụ minh họa của báo cáo; quan hệ kề theo khoảng cách Chebyshev.')
# 04
f,axes=plt.subplots(2,1,figsize=(8,4.8))
def box(ax,x,y,t,green=False):ax.add_patch(Rectangle((x-.43,y-.25),.86,.5,facecolor='#b8d5b0' if green else '#edf1f4',edgecolor='#666666'));ax.text(x,y,t,ha='center',va='center')
def arrow(ax,i,j):ax.add_patch(FancyArrowPatch((i,.71),(j,.29),arrowstyle='-|>',mutation_scale=12,color='#4b697c',linewidth=1.2))
for ax in axes:ax.set_xlim(-1.3,4.1);ax.set_ylim(-.65,1.8);ax.axis('off')
a=axes[0];a.text(-1.25,1.62,'a) Thứ tự câu hỏi',weight='bold');a.text(-1.25,1,'Đề gốc',va='center');a.text(-1.25,0,'Mã 102',va='center')
for i in range(4):box(a,i,1,f'Q{i+1}');box(a,i,0,['Q4','Q1','Q2','Q3'][i])
for i,j in enumerate([1,2,3,0]):arrow(a,i,j)
a.text(1.5,-.55,'Q4 chuyển từ vị trí 4 sang vị trí 1.',ha='center',fontsize=13)
a=axes[1];a.text(-1.25,1.62,'b) Thứ tự phương án của một câu',weight='bold');a.text(-1.25,1,'Ban đầu',va='center');a.text(-1.25,0,'Sau xáo',va='center')
for i,t in enumerate(['A: 2','B: 4','C: 6','D: 8']):box(a,i,1,t,i==2)
for i,t in enumerate(['A: 2','B: 4','C: 8','D: 6']):box(a,i,0,t,i==3)
for i,j in enumerate([0,1,3,2]):arrow(a,i,j)
a.text(1.5,-.55,'Giá trị đúng vẫn là 6; khóa C đổi thành D.',ha='center',fontsize=13)
save(f,'04_Anh_xa_khoa_cham','Ánh xạ câu và phương án','Chương 3 → I. Tính đúng của quy trình chấm → 1. Ánh xạ câu hỏi và ánh xạ phương án; sau đoạn giới thiệu hai ánh xạ.','Ánh xạ câu hỏi và phương án trước–sau xáo.','Mũi tên nối cùng một đối tượng trước và sau khi xáo. Việc đổi thứ tự câu xác định vị trí câu gốc trên đề in. Việc đổi phương án có thể làm nhãn đáp án đúng chuyển từ C sang D. Hệ thống cần lưu cả hai ánh xạ để chấm đúng và tổng hợp theo câu gốc.','Ví dụ minh họa; các giá trị phương án không đại diện cho toàn bộ ngân hàng.')
# 05 theoretical ICC
th=np.linspace(-4,4,401);f,a=plt.subplots(figsize=(7.5,4.5))
for b,c in [(-1,blue),(0,grey),(1,orange)]:a.plot(th,1/(1+np.exp(-(th-b))),label=f'a = 1, b = {b}',color=c,linewidth=2);a.scatter([b],[.5],color=c,s=35,zorder=3)
a.axhline(.5,color='#999999',linestyle='--',linewidth=1);a.set_xlabel('Năng lực θ');a.set_ylabel('Xác suất trả lời đúng');a.set_ylim(0,1);a.set_xlim(-4,4);a.legend();a.grid(alpha=.2)
save(f,'05_Duong_cong_2PL','Đường cong xác suất đúng','Chương 4 → II. Mô hình đáp ứng câu hỏi 2PL → 1. Xác suất trả lời đúng; ngay sau công thức xác suất.','Ảnh hưởng của độ khó b đến xác suất trả lời đúng khi a = 1.','Giữ độ phân biệt bằng 1 và thay đổi độ khó thành −1, 0, 1. Khi năng lực bằng độ khó, xác suất trả lời đúng bằng 0,5. Đường cong có b lớn hơn dịch về bên phải, biểu thị cần năng lực cao hơn để đạt cùng xác suất đúng.','Tính từ công thức 2PL với tham số minh họa; không phải kết quả ước lượng.','Bổ sung nếu giữ phần 2PL')
# 06 actual TIF true parameters
with open(root/'data/irt_true_params_60.csv',encoding='utf-8-sig') as s:pars=list(csv.DictReader(s))
aa=np.array([float(r['a_true']) for r in pars]);bb=np.array([float(r['b_true']) for r in pars]);prob=1/(1+np.exp(-aa[:,None]*(th[None,:]-bb[:,None])));info=(aa[:,None]**2*prob*(1-prob)).sum(axis=0)
f,a=plt.subplots(figsize=(7.5,4.3));a.plot(th,info,color=blue,linewidth=2);a.fill_between(th,info,color=blue,alpha=.1);a.set_xlabel('Năng lực θ');a.set_ylabel('Tổng thông tin của 60 câu');a.set_xlim(-4,4);a.set_ylim(bottom=0);a.grid(alpha=.2)
save(f,'06_Thong_tin_de_thi','Thông tin đề thi','Chương 4 → II. Mô hình đáp ứng câu hỏi 2PL → 2. Thông tin của câu hỏi và đề thi; sau công thức tổng thông tin.','Hàm thông tin của đề 60 câu theo tham số mô phỏng.','Ở vùng đường cong cao hơn, đề cung cấp nhiều thông tin hơn về năng lực theo mô hình 2PL. Đường cong này được cộng từ thông tin của 60 câu có tham số mô phỏng đã biết; không phải thông tin được ước lượng từ bài thi thực tế.','data/irt_true_params_60.csv; tính theo công thức Iᵢ(θ) = aᵢ²Pᵢ(θ)[1 − Pᵢ(θ)].','Bổ sung nếu giữ phần 2PL')
# 07 reproduce q4 observations exactly as N2 script, no added statistical claim
sys.path.insert(0,str(root));from core.permutations import fisher_yates_shuffle,martinez_derangement
f,axes=plt.subplots(2,1,figsize=(8,5.5));countrows=[];chis={}
for ax,gen,label in zip(axes,[fisher_yates_shuffle,martinez_derangement],['Fisher–Yates: 24 hoán vị','MPP: 9 hoán vị không có điểm cố định']):
 outcomes=[p for p in permutations(range(4)) if gen is fisher_yates_shuffle or all(i!=v for i,v in enumerate(p))];rng=random.Random(42);counts=Counter(tuple(gen(list(range(4)),seed=rng.getrandbits(64))) for _ in range(100000));obs=[counts[p] for p in outcomes];expected=100000/len(obs);stat=sum((v-expected)**2/expected for v in obs);chis[gen.__name__]=stat
 ax.bar(range(1,len(obs)+1),np.array(obs)/1000,color=blue,width=.75);ax.axhline(100/len(obs),color=orange,ls='--',label='Mức kỳ vọng đều');ax.set_title(label,fontsize=14);ax.set_ylabel('Tần suất (%)');ax.set_xticks(range(1,len(obs)+1));ax.set_xlabel('Chỉ số hoán vị (thứ tự từ điển)');ax.set_ylim(0,max(obs)/1000*1.35);ax.legend(loc='upper right',fontsize=11);ax.grid(axis='y',alpha=.2);ax.set_axisbelow(True)
 for idx,(perm,n) in enumerate(zip(outcomes,obs),1):countrows.append([gen.__name__,idx,''.join(str(v+1) for v in perm),n,expected])
with open(out/'du_lieu_tan_suat_N2_q4.csv','w',newline='',encoding='utf-8-sig') as s:w=csv.writer(s);w.writerow(['bo_sinh','chi_so','hoan_vi_1_based','so_lan','ky_vong']);w.writerows(countrows)
assert abs(chis['fisher_yates_shuffle']-18.5245)<.0001 and abs(chis['martinez_derangement']-5.4402)<.0001
save(f,'07_Tan_suat_bo_sinh','Tần suất sinh hoán vị','Chương 6 → II. N2: Kiểm định tính đều của bộ sinh; sau bảng kiểm định và trước đoạn kết luận.','Tần suất sinh các hoán vị khi q = 4, với 100.000 mẫu cho mỗi bộ sinh.','Mỗi cột ứng với một hoán vị theo thứ tự từ điển; đường đứt là tần suất kỳ vọng nếu phân phối đều. Fisher–Yates có 24 kết quả, còn MPP có 9 kết quả hợp lệ. Các cột dao động quanh mức kỳ vọng. Đây là minh họa từ mẫu hữu hạn, không phải chứng minh tính đều.','Tái lập cấu hình q = 4 theo scripts/run_all_experiments.py, seed 42; χ² tương ứng 18,5245 và 5,4402, khớp bảng N2 đã lưu.')
# 08 N3
rows=[(5,4,4,10,20),(5,5,2,5,5),(6,4,13,37,120),(6,5,4,14,30),(6,6,2,6,6),(8,6,13,51,336),(8,8,2,8,8),(10,8,13,52,720),(10,10,2,10,10),(12,10,13,57,1320),(12,12,2,12,12)]
f,a=plt.subplots(figsize=(8,4.5));x=np.arange(len(rows))
for col,label,c,mark in [(2,'Cận dưới GV',grey,'v'),(3,'Số mã tìm được',blue,'o'),(4,'Cận trên Singleton',orange,'^')]:a.plot(x,[r[col] for r in rows],marker=mark,label=label,color=c,linewidth=1.2)
a.set_yscale('log');a.set_ylabel('Số mã (thang logarit)');a.set_xticks(x,[f'{r[0]},{r[1]}' for r in rows]);a.set_xlabel('Cấu hình (q, d)');a.legend(ncol=3,fontsize=11);a.grid(alpha=.2)
save(f,'08_So_ma_va_cac_can','Số mã và các cận','Chương 6 → III. N3: Kích thước bộ mã tìm được; sau bảng số mã, trước phần giải thích trường hợp đạt tối ưu.','So sánh số mã tìm được với cận Gilbert–Varshamov và Singleton.','Đường số mã tìm được nằm giữa hai cận. Tại các cấu hình d = q, số mã tìm được bằng cận Singleton nên đạt tối ưu. Ở cấu hình khác, khoảng cách tới cận trên còn lớn. Trục tung dùng thang logarit; hình không thể hiện thời gian chạy.','benchmarks/EXPERIMENT_SUMMARY.md; seed 42, tối đa 60 mã và 3.000 lượt thử.')
# 09 RMSE
f,axes=plt.subplots(1,3,figsize=(8.5,3.7));series=[[.1647533,.095769,.0778923],[.1925936,.1152509,.0835875],[.3023959,.2856091,.2808177]]
for a,y,title in zip(axes,series,['Độ phân biệt a','Độ khó b','Năng lực θ']):a.plot([500,1000,2000],y,'o-',color=blue);a.set_title(title,fontsize=14);a.set_xticks([500,1000,2000]);a.set_xlabel('Số thí sinh');a.grid(alpha=.2);a.set_ylim(0,.35)
axes[0].set_ylabel('RMSE')
save(f,'09_RMSE_theo_co_mau','Sai số theo cỡ mẫu','Chương 6 → IV. N4: Ước lượng 2PL và đối chiếu với mirt; sau bảng RMSE.','RMSE của các tham số theo cỡ mẫu trên đề 60 câu.','Trong ba cấu hình đã đo, RMSE giảm khi số thí sinh tăng. Sai số năng lực θ giảm ít hơn sai số tham số câu a và b. Ba ô dùng chung giới hạn trục tung để dễ đối chiếu. Kết quả giới hạn trong dữ liệu mô phỏng, không bảo đảm xu hướng cho mọi dữ liệu thực.','benchmarks/EXPERIMENT_SUMMARY.md; dữ liệu mô phỏng, 60 câu.')
# 10 median only
f,a=plt.subplots(figsize=(7.5,4.3));vals=[392.415,218.750];bars=a.bar(['Tính đầy đủ','Khai thác đối xứng'],vals,color=[grey,blue],width=.5)
for b,v in zip(bars,vals):a.text(b.get_x()+b.get_width()/2,v+10,f'{v:.3f}'.replace('.',','),ha='center')
a.set_ylabel('Thời gian trung vị (ms / 50 lần tính)');a.set_ylim(0,470);a.grid(axis='y',alpha=.2);a.set_axisbelow(True)
save(f,'10_Hieu_nang_ma_tran','Hiệu năng trước và sau cải tiến','Chương 7 → II. Tận dụng tính đối xứng của ma trận khoảng cách; sau bảng kết quả đo thời gian.','Thời gian tính ma trận khoảng cách trước và sau cải tiến.','Trung vị giảm từ 392,415 ms xuống 218,750 ms, tương đương khoảng 1,79 lần. Mỗi mẫu gồm 50 lần tính, không phải thời gian tạo một kỳ thi. IQR tương ứng là 49,115 ms và 34,211 ms; do không có đầy đủ mẫu đo trong bộ hình, biểu đồ chỉ thể hiện trung vị, không dựng boxplot.','Số liệu của lần đo được ghi ở Chương 7 bản báo cáo; 30 mẫu, mỗi mẫu 50 lần tính. Không trộn với lần đo lịch sử 2,04 lần.')
# reading guide
text=['# Bộ hình và biểu đồ cho báo cáo','', 'Tệp Word được giữ nguyên. Bộ này gồm 10 hình riêng để lựa chọn chèn; tám hình phục vụ trực tiếp thuật toán/thực nghiệm, hai hình 05–06 hỗ trợ giải thích 2PL. Không bắt buộc chèn cả mười.','', '## Cách chèn và định dạng','', 'Trong Word: Insert → Pictures → This Device, chọn PNG tương ứng; dùng In Line with Text và căn giữa. Giữ đúng tỷ lệ, rộng khoảng 15–16 cm (hình nhiều chữ có thể dùng 16,5 cm nếu vừa lề). PNG ở độ phân giải 350 dpi; SVG là bản vector có thể phóng to. Các hình dùng Times New Roman; phần chú thích và lời giải thích trong Word đặt Times New Roman 14. Không kéo ảnh vượt lề.','', 'Đặt chú thích ngay dưới hình và giải thích dưới chú thích. Đánh số hình theo thứ tự xuất hiện trong từng chương, theo hệ thống bạn đang dùng. Các số 01–10 trong tên tệp chỉ để quản lý bộ hình, không phải số hình bắt buộc trong báo cáo.','', 'Nếu báo cáo đã có một trong sáu hình đã chèn trước đây, chỉ giữ một bản. Có thể thay ảnh cũ bằng ảnh tương ứng trong bộ này. Vị trí dưới đây căn cứ tên đề mục, không phụ thuộc số trang.','']
for m in metadata:
 text += [f"## {m['id']}: {m['title']}",'',f"**Mức ưu tiên:** {m['priority']}.",'',f"**Vị trí chèn:** {m['place']}",'',f"**Chú thích để chép vào Word:** Hình [số hình]. {m['caption']}",'',f"**Giải thích để chép vào Word:** {m['explain']}",'',f"**Nguồn ghi dưới hình:** {m['source']}",'']
text+=['## Lưu ý về số liệu','', 'Hình 01–04 là minh họa toán học, không phải kết quả đo thời gian. Hình 05 là ví dụ lý thuyết; hình 06 dùng tham số thật của dữ liệu mô phỏng. Hình 07 được tái lập riêng ở q = 4 và có bảng tần suất CSV đi kèm. Hình 08–09 dùng kết quả đã lưu; hình 10 dùng lần đo 1,79 lần đã thống nhất trong báo cáo. Không có dữ liệu được tạo giả để làm đẹp biểu đồ.']
(out/'HUONG_DAN_CHEN_HINH.md').write_text('\n'.join(text),encoding='utf-8-sig');(out/'thong_tin_hinh.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf-8')
# self-contained HTML with image thumbnails, source and captions; no scripts/network
import html
parts=['<!doctype html><meta charset="utf-8"><title>Bộ biểu đồ và vị trí chèn</title><style>body{font-family:Georgia,serif;max-width:1050px;margin:36px auto;color:#17232d;line-height:1.55}article{padding:24px 0;border-top:1px solid #ddd}img{max-width:100%;height:auto}h1{font-size:28px}h2{font-size:22px}.note{color:#53616c}</style><h1>Bộ hình và vị trí chèn vào báo cáo</h1><p>10 hình riêng; chọn tám hình chính và hai hình 2PL bổ sung tùy dung lượng. Các chú thích và giải thích dưới đây có thể chép vào Word.</p>']
for m in metadata:
 parts.append(f'<article><h2>{html.escape(m["id"])} · {html.escape(m["title"])}</h2><p><b>Chèn tại:</b> {html.escape(m["place"])}</p><img src="{m["id"]}.png"><p><b>Hình [số hình]. {html.escape(m["caption"])}</b></p><p>{html.escape(m["explain"])}</p><p class="note">Nguồn: {html.escape(m["source"])}</p></article>')
(out/'XEM_HINH_VA_VI_TRI_CHEN.html').write_text('\n'.join(parts),encoding='utf-8')
# overview sheets 5 per sheet
font=ImageFont.truetype('C:/Windows/Fonts/times.ttf',25)
for start in [0,5]:
 sheet=Image.new('RGB',(1500,1650),'white');draw=ImageDraw.Draw(sheet)
 for j,m in enumerate(metadata[start:start+5]):
  im=Image.open(out/f'{m["id"]}.png');im.thumbnail((700,450));x=(j%2)*750;y=(j//2)*550;draw.text((x+15,y+8),f'{start+j+1:02d}. {m["title"]}',font=font,fill='black');sheet.paste(im,(x+(750-im.width)//2,y+60))
 sheet.save(out/f'XEM_TRUOC_{start+1:02d}_{start+5:02d}.png')
# isolated plotting source in package and zip
if Path(__file__).resolve() != (out/'ve_bieu_do.py').resolve(): shutil.copy2(Path(__file__),out/'ve_bieu_do.py')
archive=root/'deliverables/Bo_bieu_do_bao_cao.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for p in out.iterdir():z.write(p,arcname=f'Bo_bieu_do_bao_cao/{p.name}')
print('Created',len(metadata),'figures; N2 chi-square:',chis);print(archive)

