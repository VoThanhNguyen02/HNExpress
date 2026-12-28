using System.ComponentModel.DataAnnotations;

namespace HNExpress.Api.Contracts;

public class AiChatRequest
{
    [Required(ErrorMessage = "Vui lòng nhập nội dung câu hỏi.")]
    [StringLength(1000, ErrorMessage = "Câu hỏi tối đa 1000 ký tự.")]
    public string Message { get; set; } = string.Empty;
}
