"""
Pseudocode: AI-Driven API Test Generator (G9.5 Create)
Input : API specification (Markdown / OpenAPI) + Business Rules (optional) + Student ID
Output: Structured Test Cases (Markdown/Excel) + Postman Collection v2.1 JSON
"""

from dataclasses import dataclass
from typing import List, Dict, Any


@dataclass
class ParameterSpec:
    name: str
    data_type: str          # "string" | "integer" | "number" | "date" | "enum"
    required: bool
    constraints: Dict[str, Any]


@dataclass
class EndpointSpec:
    method: str
    path: str
    requires_auth: bool
    requires_admin: bool
    parameters: List[ParameterSpec]
    state_rules: List[str]
    response_schema: Dict[str, Any]


@dataclass
class TestCase:
    tc_id: str
    technique: str          # "EP/BVA" | "State" | "Security" | "Schema"
    title: str
    headers: Dict[str, str]
    body: Any
    expected_status: List[int]
    assertions: List[str]


def parse_api_spec(spec_text: str, target_endpoint: str) -> EndpointSpec:
    """Trích xuất method, path, auth, danh sách tham số và kiểu dữ liệu từ spec."""
    endpoint_block = extract_section(spec_text, target_endpoint)
    method, path = split_method_and_path(target_endpoint)
    requires_auth = "Bearer" in endpoint_block or "/users/me" in path or "/admin/" in path
    requires_admin = "/admin/" in path
    sample_json = extract_json_body(endpoint_block)
    parameters = infer_parameters_from_sample(sample_json, endpoint_block)
    return EndpointSpec(
        method=method,
        path=path,
        requires_auth=requires_auth,
        requires_admin=requires_admin,
        parameters=parameters,
        state_rules=extract_state_keywords(endpoint_block),
        response_schema=infer_response_schema(endpoint_block),
    )


def generate_domain_partition_tests(ep: EndpointSpec) -> List[TestCase]:
    """Sinh test EP & BVA cho từng tham số trong body request."""
    cases = []
    valid_baseline = build_valid_payload(ep.parameters)
    cases.append(make_case("EP-Valid", "Payload hợp lệ chuẩn", valid_baseline, [200]))

    for param in ep.parameters:
        for invalid_val, label in [("", "chuỗi rỗng"), (None, "null"), (["array"], "sai kiểu mảng")]:
            payload = clone_and_set(valid_baseline, param.name, invalid_val)
            cases.append(make_case(f"EP-{param.name}", f"{param.name} là {label}", payload, [400]))

        if param.data_type in ("integer", "number"):
            min_v = param.constraints.get("min", 1)
            for boundary, status in [(min_v - 1, [400]), (min_v, [200]), (-1, [400]), ("abc", [400])]:
                payload = clone_and_set(valid_baseline, param.name, boundary)
                cases.append(make_case(f"BVA-{param.name}", f"{param.name} = {boundary}", payload, status))

        elif param.data_type == "string":
            max_len = param.constraints.get("max_len", 255)
            for val, status in [("A", [200]), ("A" * max_len, [200]), ("A" * (max_len + 1), [400])]:
                payload = clone_and_set(valid_baseline, param.name, val)
                cases.append(make_case(f"BVA-{param.name}", f"{param.name} độ dài {len(val)}", payload, status))

    cases.append(make_case("EP-EmptyBody", "Body JSON rỗng {}", {}, [400]))
    return cases


def generate_state_transition_tests(ep: EndpointSpec) -> List[TestCase]:
    """Sinh test chuyển đổi trạng thái và kiểm chứng hậu điều kiện."""
    cases = []
    if ep.requires_auth:
        cases.append(make_case("State-Auth", "Chưa đăng nhập -> Đăng nhập -> Thực thi thành công", {}, [200]))
    if ep.method == "PUT":
        cases.append(make_case("State-Overwrite", "Cập nhật lần 1 -> Ghi đè lần 2 -> GET verify", {}, [200]))
        cases.append(make_case("State-Idempotent", "Gửi lặp lại cùng payload", {}, [200]))
    if ep.method == "POST":
        cases.append(make_case("State-CreateVerify", "Tạo mới -> Truy vấn lại để xác nhận tồn tại", {}, [200]))
    return cases


def generate_security_tests(ep: EndpointSpec) -> List[TestCase]:
    """Áp dụng bộ quy tắc bảo mật SEC-01..SEC-07."""
    cases = []
    if ep.requires_auth:
        cases.append(make_case("SEC-02-NoAuth", "Thiếu header Authorization", {}, [401], auth="none"))
        cases.append(make_case("SEC-02-BadJwt", "JWT sai chữ ký", {}, [403], auth="invalid"))
    if ep.requires_admin:
        cases.append(make_case("SEC-03-RBAC", "User thường gọi API Admin", {}, [403], auth="user"))
    if "users/me" in ep.path:
        cases.append(make_case("SEC-06-MassAssign", "Chèn role='admin' vào hồ sơ", {"role": "admin"}, [400]))
    for param in ep.parameters:
        if param.data_type == "string":
            cases.append(make_case("SEC-05-SQLi", f"SQLi trong {param.name}", {param.name: "' OR '1'='1"}, [200, 400]))
            cases.append(make_case("SEC-04-XSS", f"XSS trong {param.name}", {param.name: "<script>alert(1)</script>"}, [400]))
    return cases


def generate_schema_and_protocol_tests(ep: EndpointSpec) -> List[TestCase]:
    """Kiểm tra JSON Schema, Content-Type và HTTP method."""
    return [
        make_case("Schema-ContentType", "Response Content-Type là application/json", {}, [200]),
        make_case("Schema-Body", "Response JSON khớp schema đặc tả", {}, [200]),
        make_case("Protocol-MalformedJson", "JSON lỗi cú pháp", "{broken", [400]),
        make_case("Protocol-WrongMethod", "Gọi sai HTTP method", {}, [404, 405]),
    ]


def self_critique_and_deduplicate(cases: List[TestCase]) -> List[TestCase]:
    """Loại bỏ test trùng payload, gán ID tuần tự và gắn cờ các điểm cần người dùng audit."""
    unique_cases = deduplicate_by_signature(cases)
    for idx, tc in enumerate(unique_cases, start=1):
        tc.tc_id = f"TC-GEN-{idx:03d}"
    return unique_cases


def run_pipeline(spec_text: str, target_endpoint: str, student_id: str) -> Dict[str, Any]:
    ep = parse_api_spec(spec_text, target_endpoint)
    raw_cases = (
        generate_domain_partition_tests(ep)
        + generate_state_transition_tests(ep)
        + generate_security_tests(ep)
        + generate_schema_and_protocol_tests(ep)
    )
    final_cases = self_critique_and_deduplicate(raw_cases)
    postman_collection = export_to_postman_v21(final_cases, ep, student_id)
    return {"test_cases": final_cases, "postman_collection": postman_collection}
