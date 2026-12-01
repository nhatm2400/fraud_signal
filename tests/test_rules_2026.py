"""Luật cho các thủ đoạn 2026 trên báo: cài app chiếm quyền, phạt nguội, nhà mạng, phí rút tiền, lỗi hệ thống."""
import pytest

from app import analyzer


def lv(text):
    r = analyzer.assess(text)
    return r["level"], {s["type"] for s in r["signals"]}, (r["scenario"] or {}).get("id")


@pytest.mark.parametrize("text", [
    "Bên em là bảo hiểm xã hội, cô tải file vssid.apk rồi bấm cho phép tất cả các quyền để nhận tiền hoàn nhé.",
    "Chị mở app ngân hàng, đổi giao diện sang tiếng Anh rồi làm theo em gấp trong 10 phút.",
    "Anh cài UltraViewer để bên em hỗ trợ từ xa, xong đọc em mã hiện trên màn hình.",
])
def test_remote_access_is_red(text):
    level, types, _ = lv(text)
    assert level == "red" and "remote_access" in types


def test_withdraw_fee_and_double_deposit():
    level, types, _ = lv("Sàn báo lệnh rút đã duyệt, bạn chỉ cần chuyển phí xác minh 15% là tiền về.")
    assert level != "white" and {"advance_fee", "transfer_request"} <= types
    assert "too_good" in lv("Nạp 200k nhận 400k, chuyển khoản ngay hôm nay.")[1]


def test_system_error_borrow_is_red():
    level, types, _ = lv("Em bị lỗi app không chuyển được, anh chuyển giúp em 8 triệu gấp, tối em trả.")
    assert level == "red" and "transfer_request" in types


def test_comma_ends_short_negation():
    assert "transfer_request" in lv("Bên kia không nhận được, chị chuyển tiền lại giúp em.")[1]


def test_fake_traffic_fine_and_telco():
    # Không xưng cơ quan: chỉ Vàng, vì hóa đơn thật cũng có thể kèm link và hạn chót.
    assert lv("Xe của anh vượt đèn đỏ, nộp phạt nguội trong 24 giờ kẻo tăng mức phạt: phatnguoi-vn.xyz")[0:3:2] == ("yellow", "phat_nguoi")
    assert lv("CSGT thông báo xe của anh vượt đèn đỏ, nộp phạt trong 24 giờ kẻo tăng mức phạt: phatnguoi-vn.xyz")[0] == "red"
    assert lv("Nhà mạng thông báo sim của bạn sẽ bị khóa 2 chiều hôm nay, bấm link chuẩn hóa thuê bao.")[0] == "red"


def test_topic_only_notice_not_yellow():
    assert lv("Cảnh sát giao thông nhắc: tra cứu phạt nguội vi phạm đèn giao thông trên VNeID, không qua link lạ.")[0] == "white"
