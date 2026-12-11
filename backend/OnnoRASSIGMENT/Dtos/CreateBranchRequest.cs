namespace OnnoRASSIGMENT.Dtos
{
    public class CreateBranchRequest
    {
        public string? Name { get; set; }
    }
    public record BranchDto(Guid Id, string Code, string Name, DateTimeOffset CreatedAt);

    public class CreateCourseItem
    {
        public string? Name { get; set; }
        public long? Fee { get; set; }
    }

    public class CreateProgramRequest
    {
        public string? Name { get; set; }
        public List<CreateCourseItem?>? Courses { get; set; }
    }

    public class UpdateCourseFeeRequest
    {
        public long? Fee { get; set; }
    }

    public record CourseDto(Guid Id, string Name, long Fee);

    public record ProgramDto(Guid Id, string Name, DateTimeOffset CreatedAt, List<CourseDto> Courses);
}
