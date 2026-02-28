export class ResponseDto<T> {
    success: boolean;
    statusCode: number;
    data: T;
}

export class ErrorResponseDto {
    success: boolean;
    statusCode: number;
    message: string;
    timestamp: string;
    path: string;
}
